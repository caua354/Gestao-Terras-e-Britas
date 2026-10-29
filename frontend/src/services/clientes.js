import { api } from "./api";

export const listarClientes = () => api("/clientes");
export const criarCliente = (cliente) => api("/clientes", { metodo: "POST", corpo: cliente });
export const atualizarCliente = (id, cliente) => api(`/clientes/${id}`, { metodo: "PUT", corpo: cliente });
export const obterExtrato = (clienteId) => api(`/clientes/${clienteId}/extrato`); // { texto, saldo_devedor, telefone }
