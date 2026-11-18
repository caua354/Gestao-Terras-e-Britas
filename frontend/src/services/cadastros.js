import { api } from "./api";

// tipo: "equipamento" | "funcionario" | "material" (opcional)
export const listarCadastros = (tipo) => api(`/cadastros${tipo ? `?tipo=${tipo}` : ""}`);
export const criarCadastro = (d) => api("/cadastros", { metodo: "POST", corpo: d });
export const atualizarCadastro = (id, d) => api(`/cadastros/${id}`, { metodo: "PUT", corpo: d });
export const excluirCadastro = (id) => api(`/cadastros/${id}`, { metodo: "DELETE" });
