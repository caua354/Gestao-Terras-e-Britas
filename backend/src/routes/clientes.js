import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

// RF02 — Task: Implementar endpoints de criação e listagem de clientes
router.post("/clientes", async (req, res) => {
  const { nome, telefone, endereco } = req.body;

  if (!nome || !telefone) {
    return res.status(400).json({ erro: "Nome e telefone são obrigatórios." });
  }

  try {
    const resultado = await query(
      `INSERT INTO clientes (usuario_id, nome, telefone, endereco)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [req.usuarioId, nome, telefone, endereco || null]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar cliente." });
  }
});

// RF04 — saldo devedor incluído direto na listagem, para simplificar o front-end
router.get("/clientes", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT
         c.*,
         COALESCE((
           SELECT SUM(v.valor_total) FROM vendas v
           WHERE v.cliente_id = c.id AND v.tipo = 'fiado' AND v.status = 'aberto'
         ), 0)
         -
         COALESCE((
           SELECT SUM(p.valor) FROM pagamentos p
           JOIN vendas v2 ON v2.id = p.venda_id
           WHERE v2.cliente_id = c.id AND v2.tipo = 'fiado' AND v2.status = 'aberto'
         ), 0) AS saldo_devedor
       FROM clientes c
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

// RF04 — Task: Implementar cálculo de saldo devedor por cliente (endpoint dedicado)
router.get("/clientes/:id/saldo", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT
         COALESCE(SUM(v.valor_total), 0) AS total_fiado,
         COALESCE((
           SELECT SUM(p.valor) FROM pagamentos p
           WHERE p.venda_id IN (
             SELECT id FROM vendas WHERE cliente_id = $1 AND usuario_id = $2 AND tipo = 'fiado' AND status = 'aberto'
           )
         ), 0) AS total_pago
       FROM vendas v
       WHERE v.cliente_id = $1 AND v.usuario_id = $2 AND v.tipo = 'fiado' AND v.status = 'aberto'`,
      [req.params.id, req.usuarioId]
    );
    const { total_fiado, total_pago } = resultado.rows[0];
    const saldo = Number(total_fiado) - Number(total_pago);
    return res.json({ saldo_devedor: saldo });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao calcular saldo." });
  }
});

// RF05 — Task: Implementar endpoint de geração de extrato de cobrança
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
      `SELECT id, valor_total, data_venda FROM vendas
       WHERE cliente_id = $1 AND usuario_id = $2 AND tipo = 'fiado' AND status = 'aberto'
       ORDER BY data_venda ASC`,
      [req.params.id, req.usuarioId]
    );

    const saldoResultado = await query(
      `SELECT
         COALESCE(SUM(v.valor_total), 0) AS total_fiado,
         COALESCE((
           SELECT SUM(p.valor) FROM pagamentos p
           WHERE p.venda_id IN (SELECT id FROM vendas WHERE cliente_id = $1 AND tipo = 'fiado' AND status = 'aberto')
         ), 0) AS total_pago
       FROM vendas v WHERE v.cliente_id = $1 AND v.tipo = 'fiado' AND v.status = 'aberto'`,
      [req.params.id]
    );
    const saldo = Number(saldoResultado.rows[0].total_fiado) - Number(saldoResultado.rows[0].total_pago);

    const linhas = vendasResultado.rows
      .map((v) => `- Venda #${v.id} em ${new Date(v.data_venda).toLocaleDateString("pt-BR")}: R$ ${Number(v.valor_total).toFixed(2)}`)
      .join("\n");

    const texto =
      `Olá, ${cliente.nome}! Segue seu extrato de cobrança:\n\n` +
      (linhas || "Nenhuma venda em aberto.") +
      `\n\nSaldo devedor total: R$ ${saldo.toFixed(2)}`;

    return res.json({ texto });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar extrato." });
  }
});

export default router;
