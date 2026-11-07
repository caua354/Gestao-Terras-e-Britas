import { api } from "./api";

export const listarPropostas = () => api("/propostas");
export const criarProposta = (p) => api("/propostas", { metodo: "POST", corpo: p });
export const atualizarProposta = (id, p) => api(`/propostas/${id}`, { metodo: "PUT", corpo: p });
export const mudarStatusProposta = (id, status) => api(`/propostas/${id}/status`, { metodo: "PATCH", corpo: { status } });
export const excluirProposta = (id) => api(`/propostas/${id}`, { metodo: "DELETE" });
