import { api } from "./api";

// filtros opcionais: { de, ate, categoria }
export function listarDespesas(filtros = {}) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([k, v]) => { if (v) params.append(k, v); });
  const q = params.toString();
  return api(`/despesas${q ? `?${q}` : ""}`);
}
export const criarDespesa = (d) => api("/despesas", { metodo: "POST", corpo: d });
export const atualizarDespesa = (id, d) => api(`/despesas/${id}`, { metodo: "PUT", corpo: d });
export const excluirDespesa = (id) => api(`/despesas/${id}`, { metodo: "DELETE" });
