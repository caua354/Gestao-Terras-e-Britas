const API_URL = import.meta.env.VITE_API_URL;

// Chamada SEM token — o catálogo é público (RF06)
export async function obterCatalogo(usuarioId) {
  const resposta = await fetch(`${API_URL}/catalogo/${usuarioId}`);
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao carregar catálogo.");
  return dados; // { loja: { nome, telefone }, produtos: [...] }
}

export async function obterMeuId() {
  const token = localStorage.getItem("sgcc_token");
  const resposta = await fetch(`${API_URL}/me`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao obter usuário.");
  return dados.usuarioId;
}
