import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { FORMAS_PAGAMENTO } from "../dominio.js";

const router = Router();
router.use(autenticar);

// RF04 — Registro de pagamento (quitação parcial ou total de uma venda fiada)
router.post("/pagamentos", async (req, res) => {
  const vendaId = Number(req.body.venda_id);
  const valor = Number(req.body.valor);
  const forma = req.body.forma_pagamento || null;

  if (forma && !FORMAS_PAGAMENTO.includes(forma)) {
    return res.status(400).json({ erro: "Forma de pagamento inválida." });
  }

  if (!Number.isInteger(vendaId) || !(valor > 0)) {
    return res.status(400).json({ erro: "Informe a venda e um valor maior que zero." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const vendaResultado = await client.query(
      "SELECT * FROM vendas WHERE id = $1 AND usuario_id = $2 FOR UPDATE",
      [vendaId, req.usuarioId]
    );
    const venda = vendaResultado.rows[0];
    if (!venda) throw new Error("Venda não encontrada.");
    if (venda.tipo !== "fiado") throw new Error("Só é possível registrar pagamento em vendas a prazo.");
    if (venda.status === "quitado") throw new Error("Esta venda já está quitada.");
    if (venda.status === "cancelado") throw new Error("Esta venda foi cancelada.");

    const somaResultado = await client.query(
      "SELECT COALESCE(SUM(valor), 0) AS total_pago FROM pagamentos WHERE venda_id = $1",
      [vendaId]
    );
    const jaPago = Number(somaResultado.rows[0].total_pago);
    const restante = Number(venda.valor_total) - jaPago;

    // Tolerância de meio centavo para evitar problemas de arredondamento
    if (valor > restante + 0.005) {
      throw new Error(`Valor maior que o saldo desta venda (restam R$ ${restante.toFixed(2).replace(".", ",")}).`);
    }

    await client.query("INSERT INTO pagamentos (venda_id, valor, forma_pagamento) VALUES ($1, $2, $3)", [vendaId, valor.toFixed(2), forma]);

    const totalPago = jaPago + valor;
    const quitada = totalPago >= Number(venda.valor_total) - 0.005;
    // aberto -> parcial (pagou só uma parte) -> quitado (saldo zerou)
    await client.query("UPDATE vendas SET status = $1 WHERE id = $2", [quitada ? "quitado" : "parcial", vendaId]);

    await client.query("COMMIT");
    return res.status(201).json({ mensagem: "Pagamento registrado.", total_pago: totalPago, quitada });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    return res.status(400).json({ erro: err.message || "Erro ao registrar pagamento." });
  } finally {
    client.release();
  }
});

export default router;
