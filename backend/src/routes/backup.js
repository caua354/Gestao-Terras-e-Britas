import { Router } from "express";
import { autenticar } from "../middleware/autenticar.js";
import { hojeSP } from "../dominio.js";
import { resolverPeriodo, PERIODOS } from "../services/periodo.js";
import { carregarDados, montarGestao } from "../services/gestao.js";
import { gerarPlanilhaGestao } from "../utils/gestaoXlsx.js";

const router = Router();
router.use(autenticar);

async function calcular(req, res) {
  const periodo = resolverPeriodo(req.query.periodo || "tudo");
  if (!periodo) {
    res.status(400).json({ erro: `Período inválido. Use um destes: ${Object.keys(PERIODOS).join(", ")}.` });
    return null;
  }
  const dados = await carregarDados(req.usuarioId);
  return montarGestao(dados, periodo);
}

// GET /backup/planilha?periodo=dia|semana|mes|3meses|6meses|ano|tudo
// Baixa a planilha de gestão (.xlsx) com resumo, análises e todos os dados do período.
router.get("/backup/planilha", async (req, res) => {
  try {
    const g = await calcular(req, res);
    if (!g) return;
    const arquivo = gerarPlanilhaGestao(g);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="Planilha-de-gestao-${g.periodo.chave}-${hojeSP()}.xlsx"`);
    res.setHeader("Cache-Control", "no-store");
    return res.send(arquivo);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar a planilha de gestão." });
  }
});

// GET /backup/relatorio?periodo=...  — dados já calculados; o PDF é desenhado no navegador
router.get("/backup/relatorio", async (req, res) => {
  try {
    const g = await calcular(req, res);
    if (!g) return;
    const { detalhes, ...resto } = g; // as linhas completas só servem para a planilha
    res.setHeader("Cache-Control", "no-store");
    return res.json(resto);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao gerar o relatório de gestão." });
  }
});

export default router;
