import { api } from "./api";

// filtros opcionais: { cliente_id, tipo, status, de, ate }
export function listarVendas(filtros = {}) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([chave, valor]) => {
    if (valor !== undefined && valor !== null && valor !== "") params.append(chave, valor);
  });
  const consulta = params.toString();
  return api(`/vendas${consulta ? `?${consulta}` : ""}`);
}

export const criarVenda = (venda) => api("/vendas", { metodo: "POST", corpo: venda });

export const registrarPagamento = (vendaId, valor) =>
  api("/pagamentos", { metodo: "POST", corpo: { venda_id: vendaId, valor } });
