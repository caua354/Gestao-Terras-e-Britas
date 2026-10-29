import { Router } from "express";
import { query } from "../db/index.js";

const router = Router();

// RF06 — Catálogo digital PÚBLICO.
// Esta rota NÃO usa o middleware `autenticar` de propósito: o cliente final acessa sem login.
// Mostra só itens ativos; materiais sem estoque ficam de fora. Nunca expõe estoque, clientes ou vendas.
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
      `SELECT id, nome, descricao, preco, foto_url, unidade, tipo
       FROM produtos
       WHERE usuario_id = $1
         AND ativo = TRUE
         AND (controla_estoque = FALSE OR quantidade_estoque > 0)
       ORDER BY CASE tipo WHEN 'material' THEN 1 WHEN 'servico' THEN 2 ELSE 3 END, nome ASC`,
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
