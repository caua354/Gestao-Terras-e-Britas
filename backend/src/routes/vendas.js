import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

// RF03 — Task: Implementar endpoint de registro de venda (com múltiplos itens)
router.post("/vendas", async (req, res) => {
  const { cliente_id, tipo, itens } = req.body;

  if (!cliente_id || !tipo || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({ erro: "Cliente, tipo e ao menos um item são obrigatórios." });
  }
  if (!["a_vista", "fiado"].includes(tipo)) {
    return res.status(400).json({ erro: "Tipo deve ser 'a_vista' ou 'fiado'." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Busca o preço atual de cada produto no servidor (nunca confiar no preço vindo do front-end)
    let valorTotal = 0;
    const itensComPreco = [];
    for (const item of itens) {
      const produtoResultado = await client.query(
        "SELECT preco, quantidade_estoque FROM produtos WHERE id = $1 AND usuario_id = $2",
        [item.produto_id, req.usuarioId]
      );
      const produto = produtoResultado.rows[0];
      if (!produto) {
        throw new Error(`Produto ${item.produto_id} não encontrado.`);
      }
      if (produto.quantidade_estoque < item.quantidade) {
        throw new Error(`Estoque insuficiente para o produto ${item.produto_id}.`);
      }
      const precoUnitario = Number(produto.preco);
      valorTotal += precoUnitario * item.quantidade;
      itensComPreco.push({ ...item, preco_unitario: precoUnitario });
    }

    const status = tipo === "a_vista" ? "quitado" : "aberto";

    const vendaResultado = await client.query(
      `INSERT INTO vendas (usuario_id, cliente_id, tipo, valor_total, status)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.usuarioId, cliente_id, tipo, valorTotal, status]
    );
    const venda = vendaResultado.rows[0];

    for (const item of itensComPreco) {
      await client.query(
        `INSERT INTO itens_venda (venda_id, produto_id, quantidade, preco_unitario)
         VALUES ($1, $2, $3, $4)`,
        [venda.id, item.produto_id, item.quantidade, item.preco_unitario]
      );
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

// RF03 — Task: Implementar endpoint de listagem de vendas
router.get("/vendas", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         v.id, v.tipo, v.valor_total, v.status, v.data_venda,
         c.nome AS cliente_nome,
         COALESCE(json_agg(
           json_build_object('produto_id', iv.produto_id, 'quantidade', iv.quantidade, 'preco_unitario', iv.preco_unitario)
         ) FILTER (WHERE iv.id IS NOT NULL), '[]') AS itens
       FROM vendas v
       JOIN clientes c ON c.id = v.cliente_id
       LEFT JOIN itens_venda iv ON iv.venda_id = v.id
       WHERE v.usuario_id = $1
       GROUP BY v.id, c.nome
       ORDER BY v.data_venda DESC`,
      [req.usuarioId]
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar vendas." });
  }
});

export default router;
