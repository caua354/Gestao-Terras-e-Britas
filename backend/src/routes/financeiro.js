import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";
import { REGEX_DATA, hojeSP } from "../dominio.js";

const router = Router();
router.use(autenticar);

const PERIODOS = { dia: "day", semana: "week", mes: "month" };

// Datas gravadas com o fuso da sessão do banco voltam para o horário de Brasília
const LOCAL = (coluna) => `((${coluna} AT TIME ZONE current_setting('TimeZone')) AT TIME ZONE 'America/Sao_Paulo')::date`;

// Balanço: o que entrou e o que saiu.
// Entradas = vendas à vista + pagamentos recebidos (inclui a entrada de vendas combinadas). Vendas canceladas não contam.
// Saídas = gastos registrados.
// GET /financeiro/balanco?periodo=dia|semana|mes&de=AAAA-MM-DD&ate=AAAA-MM-DD
router.get("/financeiro/balanco", async (req, res) => {
  const periodo = req.query.periodo || "mes";
  if (!PERIODOS[periodo]) return res.status(400).json({ erro: "Período inválido. Use dia, semana ou mes." });

  const padraoDias = { dia: 29, semana: 83, mes: 179 }[periodo];
  const de = req.query.de || hojeSP(-padraoDias);
  const ate = req.query.ate || hojeSP(0);
  if (!REGEX_DATA.test(de) || !REGEX_DATA.test(ate)) return res.status(400).json({ erro: "Datas inválidas (use AAAA-MM-DD)." });
  if (de > ate) return res.status(400).json({ erro: "A data inicial não pode ser depois da final." });

  const MOVIMENTOS = `
    SELECT ${LOCAL("v.data_venda")} AS dia, 'entrada' AS tipo, v.valor_total AS valor,
           'Venda #' || v.id || ' - ' || c.nome AS descricao, 'Venda à vista' AS origem
    FROM vendas v JOIN clientes c ON c.id = v.cliente_id
    WHERE v.usuario_id = $1 AND v.tipo = 'a_vista' AND v.status <> 'cancelado'
    UNION ALL
    SELECT ${LOCAL("p.data_pagamento")}, 'entrada', p.valor,
           'Recebimento da venda #' || v.id || ' - ' || c.nome, 'Recebimento'
    FROM pagamentos p
    JOIN vendas v ON v.id = p.venda_id
    JOIN clientes c ON c.id = v.cliente_id
    WHERE v.usuario_id = $1 AND v.status <> 'cancelado'
    UNION ALL
    SELECT d.data_despesa, 'saida', d.valor, d.descricao, 'Gasto: ' || d.categoria
    FROM despesas d
    WHERE d.usuario_id = $1`;

  try {
    const porPeriodo = await pool.query(
      `WITH mov AS (${MOVIMENTOS})
       SELECT to_char(date_trunc('${PERIODOS[periodo]}', dia), 'YYYY-MM-DD') AS periodo,
              COALESCE(SUM(valor) FILTER (WHERE tipo = 'entrada'), 0) AS entradas,
              COALESCE(SUM(valor) FILTER (WHERE tipo = 'saida'), 0) AS saidas
       FROM mov WHERE dia >= $2::date AND dia <= $3::date
       GROUP BY 1 ORDER BY 1`,
      [req.usuarioId, de, ate]
    );

    const movimentos = await pool.query(
      `WITH mov AS (${MOVIMENTOS})
       SELECT to_char(dia, 'YYYY-MM-DD') AS dia, tipo, valor, descricao, origem
       FROM mov WHERE dia >= $2::date AND dia <= $3::date
       ORDER BY dia DESC, tipo`,
      [req.usuarioId, de, ate]
    );

    const linhas = porPeriodo.rows.map((r) => ({
      periodo: r.periodo,
      entradas: Number(r.entradas),
      saidas: Number(r.saidas),
      saldo: Number(r.entradas) - Number(r.saidas)
    }));
    const entradas = linhas.reduce((t, l) => t + l.entradas, 0);
    const saidas = linhas.reduce((t, l) => t + l.saidas, 0);

    return res.json({
      periodo,
      de,
      ate,
      totais: { entradas, saidas, saldo: entradas - saidas },
      linhas,
      movimentos: movimentos.rows.map((m) => ({ ...m, valor: Number(m.valor) }))
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar o balanço." });
  }
});

export default router;
