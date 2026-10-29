import { api } from "./api";

// periodo: "dia" | "semana" | "mes"   (de/ate no formato AAAA-MM-DD)
export const obterRelatorioVendas = ({ periodo, de, ate }) =>
  api(`/relatorios/vendas?periodo=${periodo}&de=${de}&ate=${ate}`);
