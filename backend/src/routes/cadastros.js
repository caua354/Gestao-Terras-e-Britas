import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { TIPOS_CADASTRO } from "../dominio.js";

const router = Router();
router.use(autenticar);

function validar(body) {
  const tipo = body.tipo;
  if (!TIPOS_CADASTRO.includes(tipo)) return { erro: "Escolha se é equipamento, funcionário ou material." };
  const nome = String(body.nome || "").trim();
  if (!nome) return { erro: "Escreva o nome." };
  if (nome.length > 100) return { erro: "O nome pode ter no máximo 100 caracteres." };
  const observacao = body.observacao ? String(body.observacao).trim().slice(0, 500) : null;
  return { dados: { tipo, nome, observacao: observacao || null } };
}

const trataDuplicado = (err, res) => {
  if (err.code === "23505") return res.status(409).json({ erro: "Já existe um cadastro com esse nome nessa lista." });
  console.error(err);
  return res.status(500).json({ erro: "Erro interno ao salvar o cadastro." });
};

// Listar (opcional: ?tipo=equipamento)
router.get("/cadastros", async (req, res) => {
  const params = [req.usuarioId];
  let filtro = "";
  if (req.query.tipo) {
    if (!TIPOS_CADASTRO.includes(req.query.tipo)) return res.status(400).json({ erro: "Tipo inválido." });
    params.push(req.query.tipo);
    filtro = "AND tipo = $2";
  }
  try {
    const { rows } = await pool.query(
      `SELECT id, tipo, nome, observacao FROM cadastros WHERE usuario_id = $1 ${filtro} ORDER BY lower(nome)`,
      params
    );
    return res.json(rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar os cadastros." });
  }
});

router.post("/cadastros", async (req, res) => {
  const { erro, dados } = validar(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    const { rows } = await pool.query(
      "INSERT INTO cadastros (usuario_id, tipo, nome, observacao) VALUES ($1, $2, $3, $4) RETURNING id, tipo, nome, observacao",
      [req.usuarioId, dados.tipo, dados.nome, dados.observacao]
    );
    return res.status(201).json(rows[0]);
  } catch (err) {
    return trataDuplicado(err, res);
  }
});

router.put("/cadastros/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Cadastro inválido." });
  const { erro, dados } = validar(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    const { rows } = await pool.query(
      `UPDATE cadastros SET tipo = $1, nome = $2, observacao = $3 WHERE id = $4 AND usuario_id = $5
       RETURNING id, tipo, nome, observacao`,
      [dados.tipo, dados.nome, dados.observacao, id, req.usuarioId]
    );
    if (rows.length === 0) return res.status(404).json({ erro: "Cadastro não encontrado." });
    return res.json(rows[0]);
  } catch (err) {
    return trataDuplicado(err, res);
  }
});

// Os gastos já anotados continuam existindo (só perdem o vínculo com o cadastro).
router.delete("/cadastros/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Cadastro inválido." });
  try {
    const { rowCount } = await pool.query("DELETE FROM cadastros WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
    if (rowCount === 0) return res.status(404).json({ erro: "Cadastro não encontrado." });
    return res.json({ mensagem: "Cadastro excluído." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao excluir o cadastro." });
  }
});

export default router;
