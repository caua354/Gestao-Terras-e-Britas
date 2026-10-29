import { Router } from "express";
import { query } from "../db/index.js";

const router = Router();

// RF06 — Catálogo digital PÚBLICO.
// Esta rota NÃO usa o middleware `autenticar` de propósito: o cliente final acessa sem login.
router.get("/catalogo/:usuarioId", async (req, res) => {
  const usuarioId = Number(req.params.usuarioId);
  if (!Number.isInteger(usuarioId)) {
    return res.status(404).json({ erro: "Catálogo não encontrado." });
  }

  try {
    const lojaResultado = await query(
      "SELECT nome, telefone FROM usuarios WHERE id = $1",
      [usuarioId]
    );
    const loja = lojaResultado.rows[0];
    if (!loja) {
      return res.status(404).json({ erro: "Catálogo não encontrado." });
    }

    const produtosResultado = await query(
      `SELECT id, nome, descricao, preco, foto_url, unidade
       FROM produtos
       WHERE usuario_id = $1 AND quantidade_estoque > 0
       ORDER BY nome ASC`,
      [usuarioId]
    );

    return res.json({
      loja: { nome: loja.nome, telefone: loja.telefone },
      produtos: produtosResultado.rows
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao carregar catálogo." });
  }
});

export default router;
