import { api } from "./api";

export const listarProdutos = () => api("/produtos");
export const criarProduto = (produto) => api("/produtos", { metodo: "POST", corpo: produto });
export const atualizarProduto = (id, produto) => api(`/produtos/${id}`, { metodo: "PUT", corpo: produto });
export const alternarAtivo = (id, ativo) => api(`/produtos/${id}/ativo`, { metodo: "PATCH", corpo: { ativo } });
export const excluirProduto = (id) => api(`/produtos/${id}`, { metodo: "DELETE" });
