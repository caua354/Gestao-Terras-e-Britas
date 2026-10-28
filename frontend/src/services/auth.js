import { api } from "./api";

export function login(email, senha) {
  return api("/login", { metodo: "POST", corpo: { email, senha }, publico: true }); // { token, nome }
}

export function cadastrar(dados) {
  return api("/cadastro", { metodo: "POST", corpo: dados, publico: true });
}

export async function obterMeuId() {
  const dados = await api("/me");
  return dados.usuarioId;
}
