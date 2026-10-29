import { Router } from "express";
import { pool } from "../db/index.js";
import { autenticar } from "../middleware/autenticar.js";

const router = Router();
router.use(autenticar);

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;
const PERIODOS = { dia: "day", semana: "week", mes: "month" };

// A data da venda é gravada com o fuso da sessão do banco; aqui voltamos para o horário de Brasília
const HORA_LOCAL = "((v.data_venda AT TIME ZONE current_setting('TimeZone')) AT TIME ZONE 'America/Sao_Paulo')";

function hojeISO(deslocamentoDias = 0) {
  const d = new Date(Date.now() + deslocamentoDias * 86400000);
  return d.toISOString().slice(0, 10);
}

// Vendas por período (dia, semana ou mês) e por item.
// GET /relatorios/vendas?periodo=dia|semana|mes&de=AAAA-MM-DD&ate=AAAA-MM-DD
// Vendas canceladas não entram. A semana começa na segunda-feira.
router.get("/relatorios/vendas", async (req, res) => {
  const periodo = req.query.periodo || "dia";
  if (!PERIODOS[periodo]) {
    return res.status(400).json({ erro: "Período inválido. Use dia, semana ou mes." });
  }
  const padraoDias = { dia: 13, semana: 83, mes: 364 }[periodo];
  const de = req.query.de || hojeISO(-padraoDias);
  const ate = req.query.ate || hojeISO(0);
  if (!REGEX_DATA.test(de) || !REGEX_DATA.test(ate)) {
    return res.status(400).json({ erro: "Datas inválidas (use AAAA-MM-DD)." });
  }
  if (de > ate) {
    return res.status(400).json({ erro: "A data inicial não pode ser depois da final." });
  }

  try {
    const { rows } = await pool.query(
      `SELECT
         to_char(date_trunc('${PERIODOS[periodo]}', ${HORA_LOCAL}), 'YYYY-MM-DD') AS periodo,
         pr.id AS produto_id, pr.nome AS produto_nome, pr.unidade, pr.tipo,
         SUM(iv.quantidade) AS quantidade,
         SUM(iv.quantidade * iv.preco_unitario) AS valor
       FROM vendas v
       JOIN itens_venda iv ON iv.venda_id = v.id
       JOIN produtos pr ON pr.id = iv.produto_id
       WHERE v.usuario_id = $1
         AND v.status <> 'cancelado'
         AND ${HORA_LOCAL} >= $2::date
         AND ${HORA_LOCAL} < ($3::date + INTERVAL '1 day')
       GROUP BY 1, pr.id, pr.nome, pr.unidade, pr.tipo
       ORDER BY 1, pr.nome`,
      [req.usuarioId, de, ate]
    );

    return res.json({
      periodo,
      de,
      ate,
      linhas: rows.map((r) => ({
        periodo: r.periodo,
        produto_id: r.produto_id,
        produto_nome: r.produto_nome,
        unidade: r.unidade,
        tipo: r.tipo,
        quantidade: Number(r.quantidade),
        valor: Number(r.valor)
      }))
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar o relatório." });
  }
});

export default router;
