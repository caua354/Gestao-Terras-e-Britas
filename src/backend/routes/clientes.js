import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

function brl(valor) {
  return `R$ ${Number(valor).toFixed(2).replace(".", ",")}`;
}

// Soma dos pagamentos por venda (usado nos cálculos de saldo devedor)
const PAGAMENTOS_POR_VENDA = `(SELECT venda_id, SUM(valor) AS pago FROM pagamentos GROUP BY venda_id)`;

// RF02 — Cadastro de cliente
router.post("/clientes", async (req, res) => {
  const { nome, telefone, endereco } = req.body;

  if (!nome || !String(nome).trim() || !telefone || !String(telefone).trim()) {
    return res.status(400).json({ erro: "Nome e telefone são obrigatórios." });
  }

  try {
    const resultado = await query(
      `INSERT INTO clientes (usuario_id, nome, telefone, endereco)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.usuarioId, String(nome).trim(), String(telefone).trim(), endereco ? String(endereco).trim() : null]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar cliente." });
  }
});

// RF02 + RF04 — Listagem de clientes já com o saldo devedor calculado.
// O saldo NÃO é armazenado: é a soma das vendas fiadas em aberto menos os pagamentos registrados.
router.get("/clientes", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT c.*, COALESCE(s.saldo, 0) AS saldo_devedor
       FROM clientes c
       LEFT JOIN (
         SELECT v.cliente_id, SUM(v.valor_total - COALESCE(pg.pago, 0)) AS saldo
         FROM vendas v
         LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
         WHERE v.usuario_id = $1 AND v.tipo = 'fiado' AND v.status = 'aberto'
         GROUP BY v.cliente_id
       ) s ON s.cliente_id = c.id
       WHERE c.usuario_id = $1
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
       WHERE v.cliente_id = $1 AND v.usuario_id = $2 AND v.tipo = 'fiado' AND v.status = 'aberto'`,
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
      `SELECT v.id, v.valor_total, v.data_venda, COALESCE(pg.pago, 0) AS pago
       FROM vendas v
       LEFT JOIN ${PAGAMENTOS_POR_VENDA} pg ON pg.venda_id = v.id
       WHERE v.cliente_id = $1 AND v.usuario_id = $2 AND v.tipo = 'fiado' AND v.status = 'aberto'
       ORDER BY v.data_venda ASC`,
      [req.params.id, req.usuarioId]
    );

    let saldo = 0;
    const linhas = vendasResultado.rows.map((v) => {
      const restante = Number(v.valor_total) - Number(v.pago);
      saldo += restante;
      const data = new Date(v.data_venda).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
      const detalhePago = Number(v.pago) > 0 ? ` (já pago ${brl(v.pago)}, restam ${brl(restante)})` : "";
      return `- Venda #${v.id} em ${data}: ${brl(v.valor_total)}${detalhePago}`;
    });

    const texto =
      `Olá, ${cliente.nome}! Segue o extrato da sua conta:\n\n` +
      (linhas.length ? linhas.join("\n") : "Nenhuma venda em aberto.") +
      `\n\nSaldo devedor total: ${brl(saldo)}`;

    return res.json({ texto, saldo_devedor: saldo, telefone: cliente.telefone });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar extrato." });
  }
});

export default router;
