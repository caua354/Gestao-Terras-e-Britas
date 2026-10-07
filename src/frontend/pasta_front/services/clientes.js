const API_URL = import.meta.env.VITE_API_URL;

function getToken() {
  return localStorage.getItem("sgcc_token");
}
function authHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` };
}

export async function listarClientes() {
  const resposta = await fetch(`${API_URL}/clientes`, { headers: authHeaders() });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao listar clientes.");
  return dados;
}

export async function criarCliente(cliente) {
  const resposta = await fetch(`${API_URL}/clientes`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(cliente)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao cadastrar cliente.");
  return dados;
}

export async function obterExtrato(clienteId) {
  const resposta = await fetch(`${API_URL}/clientes/${clienteId}/extrato`, { headers: authHeaders() });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao gerar extrato.");
  return dados.texto;
}
