import { api, baixarArquivo } from "./api";

// periodo: "dia" | "semana" | "mes" | "3meses" | "6meses" | "ano" | "tudo"

// Planilha de gestão (.xlsx): o servidor monta e o navegador salva
export const baixarPlanilhaGestao = (periodo) =>
  baixarArquivo(`/backup/planilha?periodo=${encodeURIComponent(periodo)}`, "Planilha-de-gestao.xlsx");

// Relatório de gestão (PDF): o servidor calcula os números e o PDF é desenhado aqui no navegador.
// O desenho do PDF só é carregado na hora em que o botão é clicado (deixa o resto do site mais leve).
export async function baixarRelatorioGestao(periodo) {
  const dados = await api(`/backup/relatorio?periodo=${encodeURIComponent(periodo)}`);
  const { baixarRelatorioGestaoPdf } = await import("../utils/relatorioGestaoPdf");
  await baixarRelatorioGestaoPdf(dados);
}
