import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { UNIDADES, STATUS_PROPOSTA, REGEX_DATA, arredondar } from "../dominio.js";

const router = Router();
router.use(autenticar);

function validarProposta(body) {
  const clienteNome = String(body.cliente_nome || "").trim();
  if (!clienteNome) return { erro: "Informe para quem é a proposta." };
  if (clienteNome.length > 120) return { erro: "O nome do cliente pode ter no máximo 120 caracteres." };

  const titulo = body.titulo ? String(body.titulo).trim().slice(0, 150) : null;
  const documento = body.cliente_documento ? String(body.cliente_documento).replace(/\D/g, "").slice(0, 14) : null;
  if (documento && documento.length !== 11 && documento.length !== 14) return { erro: "CPF tem 11 números e CNPJ tem 14." };
  const localObra = body.local_obra ? String(body.local_obra).trim().slice(0, 200) : null;
  const objeto = body.objeto ? String(body.objeto).trim() : null;
  const condicoesGerais = body.condicoes_gerais ? String(body.condicoes_gerais).trim() : null;
  const telefone = body.cliente_telefone ? String(body.cliente_telefone).replace(/\D/g, "").slice(0, 20) : null;

  if (!Array.isArray(body.itens) || body.itens.length === 0 || body.itens.length > 40) {
    return { erro: "A proposta precisa ter de 1 a 40 itens." };
  }
  const itens = [];
  for (const i of body.itens) {
    const descricao = String(i.descricao || "").trim();
    const quantidade = Number(String(i.quantidade).replace(",", "."));
    const preco = Number(String(i.preco_unitario).replace(",", "."));
    const unidade = i.unidade || "un";
    if (!descricao || descricao.length > 150) return { erro: "Cada item precisa de uma descrição (até 150 caracteres)." };
    if (!(quantidade > 0)) return { erro: `Informe a quantidade de "${descricao}".` };
    if (Number.isNaN(preco) || preco < 0) return { erro: `Informe o preço de "${descricao}".` };
    if (!UNIDADES.includes(unidade)) return { erro: `Unidade inválida em "${descricao}".` };
    itens.push({
      produto_id: Number.isInteger(Number(i.produto_id)) && Number(i.produto_id) > 0 ? Number(i.produto_id) : null,
      descricao,
      quantidade: arredondar(quantidade),
      unidade,
      preco_unitario: arredondar(preco)
    });
  }
  const valorTotal = itens.reduce((t, i) => t + arredondar(i.quantidade * i.preco_unitario), 0);

  if (body.validade && !REGEX_DATA.test(body.validade)) return { erro: "Data de validade inválida." };
  const status = body.status || "rascunho";
  if (!STATUS_PROPOSTA.includes(status)) return { erro: "Situação inválida." };

  return {
    dados: {
      cliente_id: Number.isInteger(Number(body.cliente_id)) && Number(body.cliente_id) > 0 ? Number(body.cliente_id) : null,
      cliente_nome: clienteNome,
      cliente_telefone: telefone,
      cliente_documento: documento,
      local_obra: localObra,
      objeto,
      condicoes_gerais: condicoesGerais,
      titulo,
      itens,
      valor_total: arredondar(valorTotal).toFixed(2),
      validade: body.validade || null,
      condicoes: body.condicoes ? String(body.condicoes).trim() : null,
      observacao: body.observacao ? String(body.observacao).trim() : null,
      status
    }
  };
}

const COLUNAS = `id, cliente_id, cliente_nome, cliente_telefone, cliente_documento, local_obra, objeto, condicoes_gerais, titulo, itens, valor_total,
  to_char(validade, 'YYYY-MM-DD') AS validade, condicoes, observacao, status, criado_em`;

const formatar = (r) => ({ ...r, valor_total: Number(r.valor_total) });

router.post("/propostas", async (req, res) => {
  const { erro, dados } = validarProposta(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    if (dados.cliente_id) {
      const c = await pool.query("SELECT 1 FROM clientes WHERE id = $1 AND usuario_id = $2", [dados.cliente_id, req.usuarioId]);
      if (c.rows.length === 0) return res.status(400).json({ erro: "Cliente não encontrado." });
    }
    const { rows } = await pool.query(
      `INSERT INTO propostas (usuario_id, cliente_id, cliente_nome, cliente_telefone, cliente_documento, local_obra, objeto, condicoes_gerais,
         titulo, itens, valor_total, validade, condicoes, observacao, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, $14, $15) RETURNING ${COLUNAS}`,
      [req.usuarioId, dados.cliente_id, dados.cliente_nome, dados.cliente_telefone, dados.cliente_documento, dados.local_obra, dados.objeto,
       dados.condicoes_gerais, dados.titulo, JSON.stringify(dados.itens), dados.valor_total, dados.validade, dados.condicoes, dados.observacao, dados.status]
    );
    return res.status(201).json(formatar(rows[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao salvar a proposta." });
  }
});

router.get("/propostas", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${COLUNAS} FROM propostas WHERE usuario_id = $1 ORDER BY criado_em DESC, id DESC`,
      [req.usuarioId]
    );
    return res.json(rows.map(formatar));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar as propostas." });
  }
});

router.put("/propostas/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Proposta inválida." });
  const { erro, dados } = validarProposta(req.body);
  if (erro) return res.status(400).json({ erro });
  try {
    const { rows } = await pool.query(
      `UPDATE propostas SET cliente_id = $1, cliente_nome = $2, cliente_telefone = $3, cliente_documento = $4, local_obra = $5,
         objeto = $6, condicoes_gerais = $7, titulo = $8, itens = $9::jsonb,
         valor_total = $10, validade = $11, condicoes = $12, observacao = $13, status = $14
       WHERE id = $15 AND usuario_id = $16 RETURNING ${COLUNAS}`,
      [dados.cliente_id, dados.cliente_nome, dados.cliente_telefone, dados.cliente_documento, dados.local_obra, dados.objeto, dados.condicoes_gerais,
       dados.titulo, JSON.stringify(dados.itens), dados.valor_total, dados.validade, dados.condicoes, dados.observacao, dados.status, id, req.usuarioId]
    );
    if (rows.length === 0) return res.status(404).json({ erro: "Proposta não encontrada." });
    return res.json(formatar(rows[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao atualizar a proposta." });
  }
});

// Mudar só a situação (ex.: marcar como enviada, aceita ou recusada)
router.patch("/propostas/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Proposta inválida." });
  if (!STATUS_PROPOSTA.includes(status)) return res.status(400).json({ erro: "Situação inválida." });
  try {
    const { rows } = await pool.query(
      `UPDATE propostas SET status = $1 WHERE id = $2 AND usuario_id = $3 RETURNING ${COLUNAS}`,
      [status, id, req.usuarioId]
    );
    if (rows.length === 0) return res.status(404).json({ erro: "Proposta não encontrada." });
    return res.json(formatar(rows[0]));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao atualizar a proposta." });
  }
});

router.delete("/propostas/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ erro: "Proposta inválida." });
  try {
    const { rowCount } = await pool.query("DELETE FROM propostas WHERE id = $1 AND usuario_id = $2", [id, req.usuarioId]);
    if (rowCount === 0) return res.status(404).json({ erro: "Proposta não encontrada." });
    return res.json({ mensagem: "Proposta excluída." });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao excluir a proposta." });
  }
});

export default router;
