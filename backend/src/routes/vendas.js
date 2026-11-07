import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { UNIDADES_INTEIRAS, STATUS_VENDA, FORMAS_PAGAMENTO, REGEX_DATA, arredondar, somarDiasISO } from "../dominio.js";

const router = Router();
router.use(autenticar);

// RF03 — Registro de venda com um ou mais itens.
// Pagamento: à vista, a prazo, ou combinado (parte paga na hora em "entrada" e o resto em "parcelas").
// Cada item pode vir "de_obra": material retirado em obra, que não usa o estoque.
router.post("/vendas", async (req, res) => {
  const { cliente_id, tipo, itens, local_entrega, observacao, data_vencimento, entrada, parcelas } = req.body;

  if (!cliente_id || !tipo || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: "Escolha o cliente, a forma de pagamento e ao menos um item." });
  }
  if (!["a_vista", "fiado"].includes(tipo)) {
    return res.status(400).json({ erro: "Forma de pagamento inválida." });
  }
  if (data_vencimento && (!REGEX_DATA.test(data_vencimento) || tipo !== "fiado")) {
    return res.status(400).json({ erro: "A data de vencimento só vale para vendas a prazo (use AAAA-MM-DD)." });
  }
  if (local_entrega && String(local_entrega).length > 200) {
    return res.status(400).json({ erro: "O local de entrega pode ter no máximo 200 caracteres." });
  }
  if ((entrada || parcelas) && tipo !== "fiado") {
    return res.status(400).json({ erro: "Entrada e parcelas só valem para vendas a prazo." });
  }

  const valorEntrada = entrada && entrada.valor !== undefined && entrada.valor !== "" ? Number(String(entrada.valor).replace(",", ".")) : 0;
  if (Number.isNaN(valorEntrada) || valorEntrada < 0) {
    return res.status(400).json({ erro: "O valor da entrada é inválido." });
  }
  const formaEntrada = (entrada && entrada.forma_pagamento) || null;
  if (formaEntrada && !FORMAS_PAGAMENTO.includes(formaEntrada)) {
    return res.status(400).json({ erro: "Forma de pagamento da entrada inválida." });
  }

  const qtdParcelas = parcelas && parcelas.quantidade ? Number(parcelas.quantidade) : 0;
  if (qtdParcelas && (!Number.isInteger(qtdParcelas) || qtdParcelas < 1 || qtdParcelas > 24)) {
    return res.status(400).json({ erro: "O número de parcelas deve ficar entre 1 e 24." });
  }
  const primeiroVencimento = parcelas && parcelas.primeiro_vencimento;
  if (qtdParcelas && (!primeiroVencimento || !REGEX_DATA.test(primeiroVencimento))) {
    return res.status(400).json({ erro: "Informe a data da primeira parcela." });
  }
  const intervaloDias = parcelas && parcelas.intervalo_dias ? Number(parcelas.intervalo_dias) : 30;
  if (qtdParcelas && (!Number.isInteger(intervaloDias) || intervaloDias < 1 || intervaloDias > 90)) {
    return res.status(400).json({ erro: "O intervalo entre parcelas é inválido." });
  }

  // Junta linhas repetidas do mesmo item (e da mesma origem), para a checagem de estoque ser correta
  const quantidades = new Map();
  for (const item of itens) {
    const produtoId = Number(item.produto_id);
    const quantidade = Number(String(item.quantidade).replace(",", "."));
    if (!Number.isInteger(produtoId) || Number.isNaN(quantidade) || quantidade <= 0) {
      return res.status(400).json({ erro: "Cada linha precisa de um item e de uma quantidade maior que zero." });
    }
    const deObra = item.de_obra === true;
    const chave = `${produtoId}|${deObra}`;
    const atual = quantidades.get(chave) || { produtoId, deObra, quantidade: 0 };
    atual.quantidade = arredondar(atual.quantidade + quantidade);
    quantidades.set(chave, atual);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // O cliente precisa pertencer ao comerciante autenticado
    const clienteResultado = await client.query(
      "SELECT id FROM clientes WHERE id = $1 AND usuario_id = $2",
      [cliente_id, req.usuarioId]
    );
    if (clienteResultado.rows.length === 0) {
      throw new Error("Cliente não encontrado.");
    }

    // Quanto de cada item vai sair do estoque (linhas "de obra" não entram nessa conta)
    const doEstoque = new Map();
    for (const { produtoId, deObra, quantidade } of quantidades.values()) {
      if (!deObra) doEstoque.set(produtoId, arredondar((doEstoque.get(produtoId) || 0) + quantidade));
    }

    // Preço e estoque vêm do banco, nunca da tela (evita adulteração do valor)
    let valorTotal = 0;
    const itensComPreco = [];
    for (const { produtoId, deObra, quantidade } of quantidades.values()) {
      const produtoResultado = await client.query(
        `SELECT nome, preco, quantidade_estoque, controla_estoque, ativo, unidade
         FROM produtos WHERE id = $1 AND usuario_id = $2 FOR UPDATE`,
        [produtoId, req.usuarioId]
      );
      const produto = produtoResultado.rows[0];
      if (!produto) {
        throw new Error("Item não encontrado.");
      }
      if (!produto.ativo) {
        throw new Error(`"${produto.nome}" está desativado e não pode ser vendido.`);
      }
      if (UNIDADES_INTEIRAS.includes(produto.unidade) && !Number.isInteger(quantidade)) {
        throw new Error(`"${produto.nome}" só pode ser vendido em quantidades inteiras.`);
      }
      if (!deObra && produto.controla_estoque && Number(produto.quantidade_estoque) < doEstoque.get(produtoId)) {
        throw new Error(`Estoque insuficiente para "${produto.nome}" (disponível: ${Number(produto.quantidade_estoque)}).`);
      }
      const precoUnitario = Number(produto.preco);
      valorTotal += arredondar(precoUnitario * quantidade);
      itensComPreco.push({
        produto_id: produtoId,
        quantidade,
        preco_unitario: precoUnitario,
        de_obra: deObra,
        baixa_estoque: produto.controla_estoque && !deObra
      });
    }
    valorTotal = arredondar(valorTotal);

    // Pagamento combinado: a entrada entra como pagamento já na hora da venda
    if (valorEntrada > valorTotal + 0.005) {
      throw new Error("A entrada não pode ser maior que o total da venda.");
    }
    const entradaCobreTudo = tipo === "fiado" && valorEntrada > 0 && valorEntrada >= valorTotal - 0.005;
    const tipoFinal = entradaCobreTudo ? "a_vista" : tipo;
    const restante = arredondar(valorTotal - (entradaCobreTudo ? valorTotal : valorEntrada));
    if (tipoFinal === "fiado" && qtdParcelas && restante <= 0.005) {
      throw new Error("Não sobra valor para parcelar.");
    }

    let status = "aberto";
    if (tipoFinal === "a_vista") status = "quitado";
    else if (valorEntrada > 0) status = "parcial";

    // Cronograma de parcelas: divide o que sobra; a última absorve a diferença de arredondamento
    const cronograma = [];
    if (tipoFinal === "fiado" && qtdParcelas) {
      const base = Math.floor((restante / qtdParcelas) * 100) / 100;
      let acumulado = 0;
      for (let n = 1; n <= qtdParcelas; n++) {
        const valor = n === qtdParcelas ? arredondar(restante - acumulado) : base;
        acumulado = arredondar(acumulado + valor);
        cronograma.push({ numero: n, valor, vencimento: somarDiasISO(primeiroVencimento, (n - 1) * intervaloDias) });
      }
    }
    const vencimentoVenda = cronograma.length ? cronograma[0].vencimento : (tipoFinal === "fiado" ? data_vencimento || null : null);

    const vendaResultado = await client.query(
      `INSERT INTO vendas (usuario_id, cliente_id, tipo, valor_total, status, data_vencimento, local_entrega, observacao)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        req.usuarioId, cliente_id, tipoFinal, valorTotal.toFixed(2), status,
        vencimentoVenda,
        local_entrega ? String(local_entrega).trim() : null,
        observacao ? String(observacao).trim() : null
      ]
    );
    const venda = vendaResultado.rows[0];

    for (const item of itensComPreco) {
      await client.query(
        `INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario, de_obra)
         VALUES ($1, $2, $3, $4, $5)`,
        [venda.id, item.produto_id, item.quantidade, item.preco_unitario, item.de_obra]
      );
      // Baixa automática de estoque (só para itens que controlam estoque e não são de obra)
      if (item.baixa_estoque) {
        await client.query(
          "UPDATE produtos SET quantidade_estoque = quantidade_estoque - $1 WHERE id = $2",
          [item.quantidade, item.produto_id]
        );
      }
    }

    if (tipoFinal === "fiado" && valorEntrada > 0) {
      await client.query(
        "INSERT INTO pagamentos (venda_id, valor, forma_pagamento) VALUES ($1, $2, $3)",
        [venda.id, valorEntrada.toFixed(2), formaEntrada]
      );
    }
    for (const p of cronograma) {
      await client.query(
        "INSERT INTO parcelas_venda (venda_id, numero, valor, vencimento) VALUES ($1, $2, $3, $4)",
        [venda.id, p.numero, p.valor.toFixed(2), p.vencimento]
      );
    }

    await client.query("COMMIT");
    return res.status(201).json({ ...venda, itens: itensComPreco, parcelas: cronograma, entrada: valorEntrada });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(400).json({ erro: err.message || "Erro ao registrar venda." });
  } finally {
    client.release();
  }
});

// RF03 + RF10 — Listagem de vendas, com filtros opcionais (histórico):
// ?cliente_id=1&tipo=fiado&status=em_aberto&de=2026-11-01&ate=2026-11-30
// status aceita: aberto, parcial, quitado, cancelado ou em_aberto (aberto + parcial)
router.get("/vendas", async (req, res) => {
  const { cliente_id, tipo, status, de, ate } = req.query;

  const condicoes = ["v.usuario_id = $1"];
  const params = [req.usuarioId];

  if (cliente_id) {
    const id = Number(cliente_id);
    if (!Number.isInteger(id)) return res.status(400).json({ erro: "cliente_id inválido." });
    params.push(id);
    condicoes.push(`v.cliente_id = $${params.length}`);
  }
  if (tipo) {
    if (!["a_vista", "fiado"].includes(tipo)) return res.status(400).json({ erro: "tipo inválido." });
    params.push(tipo);
    condicoes.push(`v.tipo = $${params.length}`);
  }
  if (status) {
    if (status === "em_aberto") {
      condicoes.push("v.status IN ('aberto', 'parcial')");
    } else {
      if (!STATUS_VENDA.includes(status)) return res.status(400).json({ erro: "status inválido." });
      params.push(status);
      condicoes.push(`v.status = $${params.length}`);
    }
  }
  if (de) {
    if (!REGEX_DATA.test(de)) return res.status(400).json({ erro: "Data inicial inválida (use AAAA-MM-DD)." });
    params.push(de);
    condicoes.push(`v.data_venda >= $${params.length}::date`);
  }
  if (ate) {
    if (!REGEX_DATA.test(ate)) return res.status(400).json({ erro: "Data final inválida (use AAAA-MM-DD)." });
    params.push(ate);
    condicoes.push(`v.data_venda < ($${params.length}::date + INTERVAL '1 day')`);
  }

  try {
    const { rows } = await pool.query(
      `SELECT
         v.id, v.cliente_id, v.tipo, v.valor_total, v.status, v.data_venda,
         v.data_vencimento, v.local_entrega, v.observacao,
         c.nome AS cliente_nome,
         COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0) AS total_pago,
         COALESCE(json_agg(
           json_build_object(
             'produto_id', iv.produto_id,
             'produto_nome', pr.nome,
             'unidade', pr.unidade,
             'tipo', pr.tipo,
             'quantidade', iv.quantidade,
             'preco_unitario', iv.preco_unitario,
             'de_obra', iv.de_obra
           )
         ) FILTER (WHERE iv.id IS NOT NULL), '[]') AS itens,
         (SELECT COALESCE(json_agg(json_build_object(
                   'numero', pc.numero, 'valor', pc.valor, 'vencimento', to_char(pc.vencimento, 'YYYY-MM-DD')
                 ) ORDER BY pc.numero), '[]')
          FROM parcelas_venda pc WHERE pc.venda_id = v.id) AS parcelas
       FROM vendas v
       JOIN clientes c ON c.id = v.cliente_id
       LEFT JOIN itens_venda iv ON iv.venda_id = v.id
       LEFT JOIN produtos pr ON pr.id = iv.produto_id
       WHERE ${condicoes.join(" AND ")}
       GROUP BY v.id, c.nome
       ORDER BY v.data_venda DESC, v.id DESC`,
      params
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar vendas." });
  }
});

// RN05 — Cancelar venda: só sem pagamentos; devolve ao estoque os itens que controlam estoque
router.patch("/vendas/:id/cancelar", async (req, res) => {
  const vendaId = Number(req.params.id);
  if (!Number.isInteger(vendaId)) {
    return res.status(400).json({ erro: "Venda inválida." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const vendaResultado = await client.query(
      "SELECT id, status FROM vendas WHERE id = $1 AND usuario_id = $2 FOR UPDATE",
      [vendaId, req.usuarioId]
    );
    const venda = vendaResultado.rows[0];
    if (!venda) throw new Error("Venda não encontrada.");
    if (venda.status === "cancelado") throw new Error("Esta venda já foi cancelada.");

    const pagamentos = await client.query("SELECT 1 FROM pagamentos WHERE venda_id = $1 LIMIT 1", [vendaId]);
    if (pagamentos.rows.length > 0) {
      throw new Error("Não é possível cancelar: esta venda já tem pagamentos registrados.");
    }

    await client.query(
      `UPDATE produtos p
       SET quantidade_estoque = p.quantidade_estoque + iv.quantidade
       FROM itens_venda iv
       WHERE iv.venda_id = $1 AND iv.produto_id = p.id AND p.controla_estoque = TRUE AND iv.de_obra = FALSE`,
      [vendaId]
    );
    await client.query("UPDATE vendas SET status = 'cancelado' WHERE id = $1", [vendaId]);

    await client.query("COMMIT");
    return res.json({ mensagem: "Venda cancelada e estoque devolvido." });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(400).json({ erro: err.message || "Erro ao cancelar a venda." });
  } finally {
    client.release();
  }
});

export default router;
