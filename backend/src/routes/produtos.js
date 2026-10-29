import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

// Unidades de medida aceitas (materiais de construção e serviços por hora)
export const UNIDADES = ["un", "m3", "t", "viagem", "saco", "hora"];

// Valida e normaliza o corpo de criação/edição de produto
function validarProduto(body) {
  const { nome, preco, quantidade_estoque, estoque_minimo, foto_url, descricao, unidade } = body;

  if (!nome || !String(nome).trim()) {
    return { erro: "Nome é obrigatório." };
  }
  const precoNum = Number(preco);
  if (preco === undefined || preco === "" || Number.isNaN(precoNum) || precoNum < 0) {
    return { erro: "Preço inválido." };
  }
  const qtdNum = Number(quantidade_estoque);
  if (quantidade_estoque === undefined || quantidade_estoque === "" || !Number.isInteger(qtdNum) || qtdNum < 0) {
    return { erro: "Quantidade deve ser um número inteiro maior ou igual a zero." };
  }
  const minimoNum = estoque_minimo === undefined || estoque_minimo === "" ? 5 : Number(estoque_minimo);
  if (!Number.isInteger(minimoNum) || minimoNum < 0) {
    return { erro: "Estoque mínimo inválido." };
  }

  const unidadeFinal = unidade === undefined || unidade === "" ? "un" : String(unidade);
  if (!UNIDADES.includes(unidadeFinal)) {
    return { erro: "Unidade de medida inválida." };
  }

  return {
    dados: {
      nome: String(nome).trim(),
      preco: precoNum,
      quantidade_estoque: qtdNum,
      estoque_minimo: minimoNum,
      foto_url: foto_url ? String(foto_url).trim() : null,
      descricao: descricao ? String(descricao).trim() : null,
      unidade: unidadeFinal
    }
  };
}

// RF01 — Cadastro de produto
router.post("/produtos", async (req, res) => {
  const { erro, dados } = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `INSERT INTO produtos (usuario_id, nome, descricao, preco, quantidade_estoque, estoque_minimo, foto_url, unidade)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [req.usuarioId, dados.nome, dados.descricao, dados.preco, dados.quantidade_estoque, dados.estoque_minimo, dados.foto_url, dados.unidade]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar produto." });
  }
});

// RF01 + RF09 — Listagem (cada comerciante só vê os próprios produtos) com flag de estoque baixo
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

// RF01 — Edição
router.put("/produtos/:id", async (req, res) => {
  const { erro, dados } = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `UPDATE produtos
       SET nome = $1, preco = $2, quantidade_estoque = $3, estoque_minimo = $4, foto_url = $5, descricao = $6, unidade = $7
       WHERE id = $8 AND usuario_id = $9
       RETURNING *`,
      [dados.nome, dados.preco, dados.quantidade_estoque, dados.estoque_minimo, dados.foto_url, dados.descricao, dados.unidade, req.params.id, req.usuarioId]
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

// RF01 — Exclusão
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
    // Produto já usado em alguma venda (chave estrangeira): não pode ser excluído
    if (err.code === "23503") {
      return res.status(409).json({ erro: "Produto não pode ser excluído: já está vinculado a vendas registradas." });
    }
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao excluir produto." });
  }
});

export default router;
