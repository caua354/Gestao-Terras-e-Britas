import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

// RF04 — Task: Implementar registro de pagamento (quitação parcial/total)
router.post("/pagamentos", async (req, res) => {
  const { venda_id, valor } = req.body;

  if (!venda_id || !valor || valor <= 0) {
    return res.status(400).json({ erro: "venda_id e valor (maior que zero) são obrigatórios." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const vendaResultado = await client.query(
      "SELECT * FROM vendas WHERE id = $1 AND usuario_id = $2",
      [venda_id, req.usuarioId]
    );
    const venda = vendaResultado.rows[0];
    if (!venda) {
      throw new Error("Venda não encontrada.");
    }

    await client.query(
      "INSERT INTO pagamentos (venda_id, valor) VALUES ($1, $2)",
      [venda_id, valor]
    );

    // Verifica se a soma dos pagamentos já cobre o valor total da venda
    const somaResultado = await client.query(
      "SELECT COALESCE(SUM(valor), 0) AS total_pago FROM pagamentos WHERE venda_id = $1",
      [venda_id]
    );
    const totalPago = Number(somaResultado.rows[0].total_pago);

    if (totalPago >= Number(venda.valor_total)) {
      await client.query("UPDATE vendas SET status = 'quitado' WHERE id = $1", [venda_id]);
    }

    await client.query("COMMIT");
    return res.status(201).json({ mensagem: "Pagamento registrado.", total_pago: totalPago });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(400).json({ erro: err.message || "Erro ao registrar pagamento." });
  } finally {
    client.release();
  }
});

export default router;
