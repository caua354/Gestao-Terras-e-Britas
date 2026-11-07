import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { EMPRESA_NOME } from "../dominio.js";

const router = Router();
router.use(autenticar);

function brl(valor) {
  return `R$ ${Number(valor).toFixed(2).replace(".", ",")}`;
}

// Soma dos pagamentos por venda (usado nos cálculos de saldo devedor)
const PAGAMENTOS_POR_VENDA = `(SELECT venda_id, SUM(valor) AS pago FROM pagamentos GROUP BY venda_id)`;

// Valida o corpo de cadastro/edição de cliente
function validarCliente(body) {
  const { nome, telefone, endereco, cpf_cnpj } = body;
  if (!nome || !String(nome).trim() || !telefone || !String(telefone).trim()) {
    return { erro: "Informe o nome e o telefone do cliente." };
  }
  const documento = cpf_cnpj ? String(cpf_cnpj).replace(/\D/g, "") : "";
  if (documento && documento.length !== 11 && documento.length !== 14) {
    return { erro: "CPF deve ter 11 números e CNPJ deve ter 14." };
  }
  return {
    dados: {
      nome: String(nome).trim(),
      telefone: String(telefone).trim(),
      endereco: endereco ? String(endereco).trim() : null,
      cpf_cnpj: documento || null
    }
  };
}

// RF02 — Cadastro de cliente
router.post("/clientes", async (req, res) => {
  const { erro, dados } = validarCliente(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `INSERT INTO clientes (usuario_id, nome, telefone, endereco, cpf_cnpj)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.usuarioId, dados.nome, dados.telefone, dados.endereco, dados.cpf_cnpj]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar cliente." });
  }
});

// RF02 — Edição de cliente
router.put("/clientes/:id", async (req, res) => {
  const { erro, dados } = validarCliente(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `UPDATE clientes SET nome = $1, telefone = $2, endereco = $3, cpf_cnpj = $4
       WHERE id = $5 AND usuario_id = $6 RETURNING *`,
      [dados.nome, dados.telefone, dados.endereco, dados.cpf_cnpj, req.params.id, req.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Cliente não encontrado." });
    }
    return res.json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao editar cliente." });
  }
});

// Remover cliente: sem nenhuma venda, apaga de vez; com histórico, apenas arquiva (some das listas, vendas antigas continuam).
router.delete("/clientes/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Cliente inválido." });
  try {
    const cli = await query("SELECT id, nome FROM clientes WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
    if (cli.rows.length === 0) return res.status(404).json({ erro: "Cliente não encontrado." });

    const vendas = await query("SELECT 1 FROM vendas WHERE cliente_id = $1 LIMIT 1", [id]);
    if (vendas.rows.length === 0) {
      await query("UPDATE propostas SET cliente_id = NULL WHERE cliente_id = $1", [id]);
      await query("DELETE FROM clientes WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
      return res.json({ acao: "excluido", mensagem: `${cli.rows[0].nome} foi excluído.` });
    }

    const saldo = await query(
      `SELECT COALESCE(SUM(v.valor_total - COALESCE(pg.pago, 0)), 0) AS saldo
       FROM vendas v LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
       WHERE v.cliente_id = $1 AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')`,
      [id]
    );
    if (Number(saldo.rows[0].saldo) > 0.005) {
      return res.status(400).json({ erro: `${cli.rows[0].nome} ainda deve ${brl(saldo.rows[0].saldo)}. Receba o pagamento antes de arquivar.` });
    }
    await query("UPDATE clientes SET ativo = FALSE WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
    return res.json({ acao: "arquivado", mensagem: `${cli.rows[0].nome} foi arquivado. As vendas antigas continuam no histórico.` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao remover cliente." });
  }
});

// Trazer de volta um cliente arquivado
router.patch("/clientes/:id/reativar", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Cliente inválido." });
  try {
    const r = await query("UPDATE clientes SET ativo = TRUE WHERE id = $1 AND usuario_id = $2 RETURNING nome", [id, req.usuarioId]);
    if (r.rows.length === 0) return res.status(404).json({ erro: "Cliente não encontrado." });
    return res.json({ mensagem: `${r.rows[0].nome} voltou para a lista de clientes.` });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao reativar cliente." });
  }
});

// RF02 + RF04 — Listagem de clientes já com o saldo devedor calculado.
// O saldo NÃO é armazenado: é a soma das vendas a prazo em aberto menos os pagamentos registrados.
router.get("/clientes", async (req, res) => {
  const arquivados = req.query.arquivados === "1";
  try {
    const resultado = await query(
      `SELECT c.*, COALESCE(s.saldo, 0) AS saldo_devedor,
              EXISTS (SELECT 1 FROM vendas vv WHERE vv.cliente_id = c.id) AS tem_historico
       FROM clientes c
       LEFT JOIN (
         SELECT v.cliente_id, SUM(v.valor_total - COALESCE(pg.pago, 0)) AS saldo
         FROM vendas v
         LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
         WHERE v.usuario_id = $1 AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')
         GROUP BY v.cliente_id
       ) s ON s.cliente_id = c.id
       WHERE c.usuario_id = $1 AND c.ativo = ${arquivados ? "FALSE" : "TRUE"}
       ORDER BY c.id DESC`,
      [req.usuarioId]
    );
    return res.json(resultado.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar clientes." });
  }
});

// RF04 — Saldo devedor de um cliente
router.get("/clientes/:id/saldo", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT COALESCE(SUM(v.valor_total - COALESCE(pg.pago, 0)), 0) AS saldo
       FROM vendas v
       LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
       WHERE v.cliente_id = $1 AND v.usuario_id = $2 AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')`,
      [req.params.id, req.usuarioId]
    );
    return res.json({ saldo_devedor: Number(resultado.rows[0].saldo) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao calcular saldo." });
  }
});

// RF05 — Extrato de cobrança em texto, pronto para enviar pelo WhatsApp
router.get("/clientes/:id/extrato", async (req, res) => {
  try {
    const clienteResultado = await query(
      "SELECT nome, telefone FROM clientes WHERE id = $1 AND usuario_id = $2",
      [req.params.id, req.usuarioId]
    );
    const cliente = clienteResultado.rows[0];
    if (!cliente) {
      return res.status(404).json({ erro: "Cliente não encontrado." });
    }

    const vendasResultado = await query(
      `SELECT v.id, v.valor_total, v.data_venda, v.data_vencimento, COALESCE(pg.pago, 0) AS pago
       FROM vendas v
       LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
       WHERE v.cliente_id = $1 AND v.usuario_id = $2 AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')
       ORDER BY v.data_venda ASC`,
      [req.params.id, req.usuarioId]
    );

    // Parcelas combinadas das vendas em aberto (cronograma informativo)
    const parcelasResultado = await query(
      `SELECT pc.venda_id, pc.numero, pc.valor, pc.vencimento
       FROM parcelas_venda pc
       WHERE pc.venda_id = ANY($1::int[])
       ORDER BY pc.venda_id, pc.numero`,
      [vendasResultado.rows.map((v) => v.id)]
    );
    const parcelasPorVenda = new Map();
    for (const pc of parcelasResultado.rows) {
      if (!parcelasPorVenda.has(pc.venda_id)) parcelasPorVenda.set(pc.venda_id, []);
      parcelasPorVenda.get(pc.venda_id).push(pc);
    }

    let saldo = 0;
    const linhas = vendasResultado.rows.map((v) => {
      const restante = Number(v.valor_total) - Number(v.pago);
      saldo += restante;
      const data = new Date(v.data_venda).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
      const detalhePago = Number(v.pago) > 0 ? ` (já pago ${brl(v.pago)}, restam ${brl(restante)})` : "";
      const vence = v.data_vencimento
        ? ` - vence em ${new Date(v.data_vencimento).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`
        : "";
      const parcelas = (parcelasPorVenda.get(v.id) || [])
        .map((pc) => `\n   ${pc.numero}ª parcela: ${brl(pc.valor)} - vence em ${new Date(pc.vencimento).toLocaleDateString("pt-BR", { timeZone: "UTC" })}`)
        .join("");
      return `- Venda #${v.id} em ${data}: ${brl(v.valor_total)}${detalhePago}${parcelas ? "" : vence}${parcelas}`;
    });

    const texto =
      `Olá, ${cliente.nome}! Aqui é da ${EMPRESA_NOME}. Segue o extrato da sua conta:\n\n` +
      (linhas.length ? linhas.join("\n") : "Nenhuma venda em aberto.") +
      `\n\nTotal a pagar: ${brl(saldo)}`;

    return res.json({ texto, saldo_devedor: saldo, telefone: cliente.telefone });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar extrato." });
  }
});

export default router;
