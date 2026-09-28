import { Router } from "express";
import { query } from "../db/index.js";

const router = Router();

// RF06 — Task: Implementar endpoint público do catálogo
// IMPORTANTE: esta rota NÃO usa o middleware `autenticar` de propósito —
// o catálogo precisa ser acessível pelo cliente final sem login (RF06).
router.get("/catalogo/:usuarioId", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT id, nome, descricao, preco, foto_url
       FROM produtos
       WHERE usuario_id = $1 AND quantidade_estoque > 0
       ORDER BY nome ASC`,
      [req.params.usuarioId]
    );

    const lojaResultado = await query(
      "SELECT nome, telefone FROM usuarios WHERE id = $1",
      [req.params.usuarioId]
    );
    const loja = lojaResultado.rows[0];

    if (!loja) {
      return res.status(404).json({ erro: "Comerciante não encontrado." });
    }

    return res.json({ loja: { nome: loja.nome, telefone: loja.telefone }, produtos: resultado.rows });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao carregar catálogo." });
  }
});

export default router;
