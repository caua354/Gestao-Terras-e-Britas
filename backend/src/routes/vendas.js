import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

// RF03 — Registro de venda (à vista ou fiada) com um ou mais produtos
router.post("/vendas", async (req, res) => {
  const { cliente_id, tipo, itens } = req.body;

  if (!cliente_id || !tipo || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: "Cliente, tipo e ao menos um item são obrigatórios." });
  }
  if (!["a_vista", "fiado"].includes(tipo)) {
    return res.status(400).json({ erro: "Tipo deve ser 'a_vista' ou 'fiado'." });
  }

  // Junta linhas repetidas do mesmo produto, para a checagem de estoque ser correta
  const quantidades = new Map();
  for (const item of itens) {
    const produtoId = Number(item.produto_id);
    const quantidade = Number(item.quantidade);
    if (!Number.isInteger(produtoId) || !Number.isInteger(quantidade) || quantidade <= 0) {
      return res.status(400).json({ erro: "Cada item precisa de produto e quantidade inteira maior que zero." });
    }
    quantidades.set(produtoId, (quantidades.get(produtoId) || 0) + quantidade);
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

    // Preço e estoque vêm do banco, nunca da tela (evita adulteração do valor)
    let valorTotal = 0;
    const itensComPreco = [];
    for (const [produtoId, quantidade] of quantidades) {
      const produtoResultado = await client.query(
        "SELECT nome, preco, quantidade_estoque FROM produtos WHERE id = $1 AND usuario_id = $2 FOR UPDATE",
        [produtoId, req.usuarioId]
      );
      const produto = produtoResultado.rows[0];
      if (!produto) {
        throw new Error("Produto não encontrado.");
      }
      if (produto.quantidade_estoque < quantidade) {
        throw new Error(`Estoque insuficiente para "${produto.nome}" (disponível: ${produto.quantidade_estoque}).`);
      }
      const precoUnitario = Number(produto.preco);
      valorTotal += precoUnitario * quantidade;
      itensComPreco.push({ produto_id: produtoId, quantidade, preco_unitario: precoUnitario });
    }

    const status = tipo === "a_vista" ? "quitado" : "aberto";

    const vendaResultado = await client.query(
      `INSERT INTO vendas (usuario_id, cliente_id, tipo, valor_total, status)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.usuarioId, cliente_id, tipo, valorTotal.toFixed(2), status]
    );
    const venda = vendaResultado.rows[0];

    for (const item of itensComPreco) {
      await client.query(
        `INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario)
         VALUES ($1, $2, $3, $4)`,
        [venda.id, item.produto_id, item.quantidade, item.preco_unitario]
      );
      // Baixa automática de estoque
      await client.query(
        "UPDATE produtos SET quantidade_estoque = quantidade_estoque - $1 WHERE id = $2",
        [item.quantidade, item.produto_id]
      );
    }

    await client.query("COMMIT");
    return res.status(201).json({ ...venda, itens: itensComPreco });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(400).json({ erro: err.message || "Erro ao registrar venda." });
  } finally {
    client.release();
  }
});

// RF03 + RF10 — Listagem de vendas, com filtros opcionais (histórico):
// ?cliente_id=1&tipo=fiado&status=aberto&de=2026-11-01&ate=2026-11-30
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
    if (!["aberto", "quitado"].includes(status)) return res.status(400).json({ erro: "status inválido." });
    params.push(status);
    condicoes.push(`v.status = $${params.length}`);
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
         c.nome AS cliente_nome,
         COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0) AS total_pago,
         COALESCE(json_agg(
           json_build_object(
             'produto_id', iv.produto_id,
             'produto_nome', pr.nome,
             'unidade', pr.unidade,
             'quantidade', iv.quantidade,
             'preco_unitario', iv.preco_unitario
           )
         ) FILTER (WHERE iv.id IS NOT NULL), '[]') AS itens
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

export default router;
