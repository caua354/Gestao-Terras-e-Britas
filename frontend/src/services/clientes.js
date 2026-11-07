import { api } from "./api";

export const listarClientes = (arquivados = false) => api(`/clientes${arquivados ? "?arquivados=1" : ""}`);
export const removerCliente = (id) => api(`/clientes/${id}`, { metodo: "DELETE" }); // { acao: "excluido" | "arquivado", mensagem }
export const reativarCliente = (id) => api(`/clientes/${id}/reativar`, { metodo: "PATCH" });
export const criarCliente = (cliente) => api("/clientes", { metodo: "POST", corpo: cliente });
export const atualizarCliente = (id, cliente) => api(`/clientes/${id}`, { metodo: "PUT", corpo: cliente });
export const obterExtrato = (clienteId) => api(`/clientes/${clienteId}/extrato`); // { texto, saldo_devedor, telefone }
