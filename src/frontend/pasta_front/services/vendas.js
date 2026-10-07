const API_URL = import.meta.env.VITE_API_URL;

function getToken() {
  return localStorage.getItem("sgcc_token");
}
function authHeaders() {
  return { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` };
}

export async function listarVendas() {
  const resposta = await fetch(`${API_URL}/vendas`, { headers: authHeaders() });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao listar vendas.");
  return dados;
}

export async function criarVenda(venda) {
  const resposta = await fetch(`${API_URL}/vendas`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(venda)
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao registrar venda.");
  return dados;
}

export async function registrarPagamento(vendaId, valor) {
  const resposta = await fetch(`${API_URL}/pagamentos`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ venda_id: vendaId, valor })
  });
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro || "Erro ao registrar pagamento.");
  return dados;
}
