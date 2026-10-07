const API_URL = import.meta.env.VITE_API_URL;

function getToken() {
  return localStorage.getItem("sgcc_token");
}
function authHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` };
}

export async function listarProdutos() {
  const resposta = await fetch(`${API_URL}/produtos`, { headers: authHeaders() });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao listar produtos.");
  return dados;
}

export async function criarProduto(produto) {
  const resposta = await fetch(`${API_URL}/produtos`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(produto)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao cadastrar produto.");
  return dados;
}

export async function atualizarProduto(id, produto) {
  const resposta = await fetch(`${API_URL}/produtos/${id}`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify(produto)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao editar produto.");
  return dados;
}

export async function excluirProduto(id) {
  const resposta = await fetch(`${API_URL}/produtos/${id}`, {
    method: "DELETE",
    headers: authHeaders()
  });
  if (!resposta.ok) {
    const dados = await resposta.json().catch(() => ({}));
    throw new Error(dados.erro || "Erro ao excluir produto.");
  }
}
