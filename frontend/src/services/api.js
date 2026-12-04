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

// Baixa um arquivo (planilha, por exemplo) de uma rota protegida e salva no computador.
// Não dá para usar um link comum, porque a rota exige o token de login.
export async function baixarArquivo(caminho, nomePadrao) {
  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, { headers: { Authorization: `Bearer ${getToken()}` } });
  } catch {
    throw new Error("Não foi possível conectar ao servidor. Tente novamente em instantes.");
  }

  if (resposta.status === 401) {
    limparSessao();
    window.location.href = "/login";
    throw new Error("Sessão expirada. Faça login novamente.");
  }
  if (!resposta.ok) {
    let mensagem = "Não foi possível baixar o arquivo.";
    try { mensagem = (await resposta.json()).erro || mensagem; } catch { /* resposta sem JSON */ }
    throw new Error(mensagem);
  }

  // Usa o nome sugerido pelo servidor, se vier; senão o nome padrão
  const sugerido = /filename="?([^";]+)"?/.exec(resposta.headers.get("Content-Disposition") || "");
  const blob = await resposta.blob();
  const endereco = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = endereco;
  link.download = (sugerido && sugerido[1]) || nomePadrao;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(endereco), 1000);
}
