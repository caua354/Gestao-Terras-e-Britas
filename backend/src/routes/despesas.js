import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { CATEGORIAS_DESPESA, FORMAS_PAGAMENTO, REGEX_DATA, hojeSP } from "../dominio.js";

const router = Router();
router.use(autenticar);

function validarDespesa(body) {
  const descricao = String(body.descricao || "").trim();
  if (!descricao) return { erro: "Escreva com o que foi o gasto." };
  if (descricao.length > 150) return { erro: "A descrição pode ter no máximo 150 caracteres." };

  const valor = Number(String(body.valor).replace(",", "."));
  if (!(valor > 0) || valor > 99999999) return { erro: "Informe o valor do gasto (maior que zero)." };

  const categoria = body.categoria || "outros";
  if (!CATEGORIAS_DESPESA.includes(categoria)) return { erro: "Categoria inválida." };

  const data = body.data_despesa || hojeSP();
  if (!REGEX_DATA.test(data)) return { erro: "Data inválida (use AAAA-MM-DD)." };

  const forma = body.forma_pagamento || null;
  if (forma && !FORMAS_PAGAMENTO.includes(forma)) return { erro: "Forma de pagamento inválida." };

  const observacao = body.observacao ? String(body.observacao).trim().slice(0, 500) : null;
  const cadastroId = Number.isInteger(Number(body.cadastro_id)) && Number(body.cadastro_id) > 0 ? Number(body.cadastro_id) : null;
  return { dados: { descricao, valor: valor.toFixed(2), categoria, data, forma, observacao, cadastroId } };
}

// Registrar um gasto
router.post("/despesas", async (req, res) => {
  const { erro, dados } = validarDespesa(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    if (dados.cadastroId) {
      const c = await pool.query("SELECT 1 FROM cadastros WHERE id = $1 AND usuario_id = $2", [dados.cadastroId, req.usuarioId]);
      if (c.rows.length === 0) return res.status(400).json({ erro: "Item do cadastro não encontrado." });
    }
    const { rows } = await pool.query(
      `INSERT INTO despesas (usuario_id, descricao, categoria, valor, data_despesa, forma_pagamento, observacao, cadastro_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [req.usuarioId, dados.descricao, dados.categoria, dados.valor, dados.data, dados.forma, dados.observacao, dados.cadastroId]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao registrar o gasto." });
  }
});

// Listar gastos (filtros: ?de=AAAA-MM-DD&ate=AAAA-MM-DD&categoria=combustivel)
router.get("/despesas", async (req, res) => {
  const { de, ate, categoria } = req.query;
  const condicoes = ["usuario_id = $1"];
  const params = [req.usuarioId];

  if (de) {
    if (!REGEX_DATA.test(de)) return res.status(400).json({ erro: "Data inicial inválida." });
    params.push(de);
    condicoes.push(`data_despesa >= $${params.length}::date`);
  }
  if (ate) {
    if (!REGEX_DATA.test(ate)) return res.status(400).json({ erro: "Data final inválida." });
    params.push(ate);
    condicoes.push(`data_despesa <= $${params.length}::date`);
  }
  if (categoria) {
    if (!CATEGORIAS_DESPESA.includes(categoria)) return res.status(400).json({ erro: "Categoria inválida." });
    params.push(categoria);
    condicoes.push(`categoria = $${params.length}`);
  }

  try {
    const { rows } = await pool.query(
      `SELECT d.id, d.descricao, d.categoria, d.valor, to_char(d.data_despesa, 'YYYY-MM-DD') AS data_despesa, d.forma_pagamento, d.observacao,
              d.cadastro_id, c.nome AS cadastro_nome, c.tipo AS cadastro_tipo
       FROM despesas d LEFT JOIN cadastros c ON c.id = d.cadastro_id
       WHERE ${condicoes.join(" AND ").replace(/(^|AND )(usuario_id|data_despesa|categoria)/g, "$1d.$2")}
       ORDER BY d.data_despesa DESC, d.id DESC`,
      params
    );
    return res.json(rows.map((r) => ({ ...r, valor: Number(r.valor) })));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar os gastos." });
  }
});

router.put("/despesas/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Gasto inválido." });
  const { erro, dados } = validarDespesa(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    const { rows } = await pool.query(
      `UPDATE despesas SET descricao = $1, categoria = $2, valor = $3, data_despesa = $4, forma_pagamento = $5, observacao = $6, cadastro_id = $7
       WHERE id = $8 AND usuario_id = $9 RETURNING *`,
      [dados.descricao, dados.categoria, dados.valor, dados.data, dados.forma, dados.observacao, dados.cadastroId, id, req.usuarioId]
    );
    if (rows.length === 0) return res.status(404).json({ erro: "Gasto não encontrado." });
    return res.json(rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao atualizar o gasto." });
  }
});

router.delete("/despesas/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Gasto inválido." });
  try {
    const { rowCount } = await pool.query("DELETE FROM despesas WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
    if (rowCount === 0) return res.status(404).json({ erro: "Gasto não encontrado." });
    return res.json({ mensagem: "Gasto excluído." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao excluir o gasto." });
  }
});

export default router;
