const API_URL = import.meta.env.VITE_API_URL;

export function getToken() {
  return localStorage.getItem("sgcc_token");
}

export function limparSessao() {
  localStorage.removeItem("sgcc_token");
  localStorage.removeItem("sgcc_nome");
}

// Função única de chamada à API: anexa o token, trata erros e sessão expirada
export async function api(caminho, { metodo = "GET", corpo, publico = false } = {}) {
  const headers = {};
  if (corpo !== undefined) headers["Content-Type"] = "application/json";
  if (!publico) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined
    });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Tente novamente em instantes.");
  }

  // Token ausente/expirado em rota protegida: volta para o login
  if (resposta.status === 401 && !publico) {
    limparSessao();
    window.location.href = "/login";
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  if (resposta.status === 204) return null;

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    dados = null;
  }

  if (!resposta.ok) {
    throw new Error((dados && dados.erro) || "Erro ao processar a requisição.");
  }
  return dados;
}
