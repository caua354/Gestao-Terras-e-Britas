import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

router.post("/produtos", async (req, res) => {
  const { nome, preco, quantidade_estoque, estoque_minimo, foto_url, descricao } = req.body;

  if (!nome || preco === undefined || quantidade_estoque === undefined) {
    return res.status(400).json({ erro: "Nome, preço e quantidade são obrigatórios." });
  }

  try {
    const resultado = await query(
      `INSERT INTO produtos (usuario_id, nome, descricao, preco, quantidade_estoque, estoque_minimo, foto_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [req.usuarioId, nome, descricao || null, preco, quantidade_estoque, estoque_minimo ?? 5, foto_url || null]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar produto." });
  }
});

// RF09 — Task: Implementar lógica de verificação de estoque baixo no back-end
router.get("/produtos", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT *, (quantidade_estoque <= estoque_minimo) AS estoque_baixo
       FROM produtos WHERE usuario_id = $1 ORDER BY id DESC`,
      [req.usuarioId]
    );
    return res.json(resultado.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar produtos." });
  }
});

// Task — Implementar edição de produto
router.put("/produtos/:id", async (req, res) => {
  const { nome, preco, quantidade_estoque, estoque_minimo, foto_url, descricao } = req.body;

  try {
    const resultado = await query(
      `UPDATE produtos
       SET nome = $1, preco = $2, quantidade_estoque = $3, estoque_minimo = $4, foto_url = $5, descricao = $6
       WHERE id = $7 AND usuario_id = $8
       RETURNING *`,
      [nome, preco, quantidade_estoque, estoque_minimo, foto_url || null, descricao || null, req.params.id, req.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Produto não encontrado." });
    }
    return res.json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao editar produto." });
  }
});

// Task — Implementar exclusão de produto
router.delete("/produtos/:id", async (req, res) => {
  try {
    const resultado = await query(
      "DELETE FROM produtos WHERE id = $1 AND usuario_id = $2 RETURNING id",
      [req.params.id, req.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Produto não encontrado." });
    }
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    // Erro comum aqui: produto já usado em alguma venda (FK) — não pode ser excluído
    if (err.code === "23503") {
      return res.status(409).json({ erro: "Produto não pode ser excluído: já está vinculado a vendas registradas." });
    }
    return res.status(500).json({ erro: "Erro interno ao excluir produto." });
  }
});

export default router;
