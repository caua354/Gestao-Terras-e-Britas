import { Router } from "express";
import { query } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { TIPOS_ITEM, UNIDADES, UNIDADES_INTEIRAS, UNIDADE_PADRAO, arredondar } from "../dominio.js";

const router = Router();
router.use(autenticar);

// Aceita número ou texto com vírgula ("6,5")
function lerNumero(valor) {
  if (valor === undefined || valor === null || valor === "") return NaN;
  return Number(String(valor).replace(",", "."));
}

// Valida e normaliza o corpo de criação/edição de item do catálogo
function validarProduto(body) {
  const { nome, preco, foto_url, descricao } = body;

  if (!nome || !String(nome).trim()) {
    return { erro: "Informe o nome do item." };
  }

  const tipo = body.tipo === undefined || body.tipo === "" ? "material" : String(body.tipo);
  if (!TIPOS_ITEM.includes(tipo)) {
    return { erro: "Tipo de item inválido." };
  }

  const unidade = body.unidade === undefined || body.unidade === "" ? UNIDADE_PADRAO[tipo] : String(body.unidade);
  if (!UNIDADES.includes(unidade)) {
    return { erro: "Unidade de medida inválida." };
  }

  const precoNum = lerNumero(preco);
  if (Number.isNaN(precoNum) || precoNum < 0) {
    return { erro: "Informe um preço válido (zero ou maior). Use 0 para itens sob consulta." };
  }

  // Só materiais controlam estoque por padrão; serviços e locações não geram baixa nem alerta
  const controlaEstoque = body.controla_estoque === undefined ? tipo === "material" : Boolean(body.controla_estoque);
  const inteira = UNIDADES_INTEIRAS.includes(unidade);

  let quantidade = 0;
  let minimo = 0;
  let capacidade = null;

  if (controlaEstoque) {
    quantidade = lerNumero(body.quantidade_estoque);
    if (Number.isNaN(quantidade) || quantidade < 0) {
      return { erro: "Informe a quantidade em estoque (zero ou maior)." };
    }
    minimo = body.estoque_minimo === undefined || body.estoque_minimo === "" ? 5 : lerNumero(body.estoque_minimo);
    if (Number.isNaN(minimo) || minimo < 0) {
      return { erro: "Estoque mínimo inválido." };
    }
    if (inteira && (!Number.isInteger(quantidade) || !Number.isInteger(minimo))) {
      return { erro: "Para esta unidade, use apenas números inteiros no estoque e no mínimo." };
    }
    if (body.capacidade !== undefined && body.capacidade !== "" && body.capacidade !== null) {
      capacidade = lerNumero(body.capacidade);
      if (Number.isNaN(capacidade) || capacidade <= 0) {
        return { erro: "A capacidade do pátio deve ser maior que zero." };
      }
    }
  }

  return {
    dados: {
      nome: String(nome).trim(),
      tipo,
      unidade,
      preco: arredondar(precoNum),
      controla_estoque: controlaEstoque,
      quantidade_estoque: arredondar(quantidade),
      estoque_minimo: arredondar(minimo),
      capacidade: capacidade === null ? null : arredondar(capacidade),
      foto_url: foto_url ? String(foto_url).trim() : null,
      descricao: descricao ? String(descricao).trim() : null
    }
  };
}

// RF01 — Cadastro de item (material, serviço ou locação)
router.post("/produtos", async (req, res) => {
  const { erro, dados } = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `INSERT INTO produtos
         (usuario_id, nome, descricao, preco, quantidade_estoque, estoque_minimo, foto_url,
          unidade, tipo, controla_estoque, capacidade)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        req.usuarioId, dados.nome, dados.descricao, dados.preco, dados.quantidade_estoque,
        dados.estoque_minimo, dados.foto_url, dados.unidade, dados.tipo, dados.controla_estoque, dados.capacidade
      ]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar o item." });
  }
});

// RF01 + RF09 — Listagem (cada comerciante só vê os próprios itens) com flag de estoque baixo
router.get("/produtos", async (req, res) => {
  try {
    const resultado = await query(
      `SELECT *,
              (controla_estoque AND ativo AND quantidade_estoque <= estoque_minimo) AS estoque_baixo
       FROM produtos
       WHERE usuario_id = $1
       ORDER BY ativo DESC,
                CASE tipo WHEN 'material' THEN 1 WHEN 'servico' THEN 2 ELSE 3 END,
                nome ASC`,
      [req.usuarioId]
    );
    return res.json(resultado.rows);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao listar os itens." });
  }
});

// RF01 — Edição
router.put("/produtos/:id", async (req, res) => {
  const { erro, dados } = validarProduto(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const resultado = await query(
      `UPDATE produtos
       SET nome = $1, preco = $2, quantidade_estoque = $3, estoque_minimo = $4, foto_url = $5,
           descricao = $6, unidade = $7, tipo = $8, controla_estoque = $9, capacidade = $10
       WHERE id = $11 AND usuario_id = $12
       RETURNING *`,
      [
        dados.nome, dados.preco, dados.quantidade_estoque, dados.estoque_minimo, dados.foto_url,
        dados.descricao, dados.unidade, dados.tipo, dados.controla_estoque, dados.capacidade,
        req.params.id, req.usuarioId
      ]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Item não encontrado." });
    }
    return res.json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao editar o item." });
  }
});

// RF01 — Ativar ou desativar (item desativado some do catálogo público e das novas vendas)
router.patch("/produtos/:id/ativo", async (req, res) => {
  if (typeof req.body.ativo !== "boolean") {
    return res.status(400).json({ erro: "Informe ativo como verdadeiro ou falso." });
  }
  try {
    const resultado = await query(
      "UPDATE produtos SET ativo = $1 WHERE id = $2 AND usuario_id = $3 RETURNING *",
      [req.body.ativo, req.params.id, req.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Item não encontrado." });
    }
    return res.json(resultado.rows[0]);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao atualizar o item." });
  }
});

// RF01 — Exclusão (só para itens que nunca foram vendidos)
router.delete("/produtos/:id", async (req, res) => {
  try {
    const resultado = await query(
      "DELETE FROM produtos WHERE id = $1 AND usuario_id = $2 RETURNING id",
      [req.params.id, req.usuarioId]
    );
    if (resultado.rows.length === 0) {
      return res.status(404).json({ erro: "Item não encontrado." });
    }
    return res.status(204).send();
  } catch (err) {
    // Item já usado em alguma venda (chave estrangeira): não pode ser excluído
    if (err.code === "23503") {
      return res.status(409).json({ erro: "Este item já foi usado em vendas e não pode ser excluído. Use \"Desativar\" para tirá-lo do catálogo." });
    }
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao excluir o item." });
  }
});

export default router;
