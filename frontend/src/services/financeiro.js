import { api } from "./api";

// Balanço de entradas e saídas. periodo: "dia" | "semana" | "mes"
export const obterBalanco = ({ periodo, de, ate }) => api(`/financeiro/balanco?periodo=${periodo}&de=${de}&ate=${ate}`);
