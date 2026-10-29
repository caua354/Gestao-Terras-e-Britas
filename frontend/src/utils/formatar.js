export function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function data(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

// Unidades de medida dos materiais (valor salvo no banco -> como aparece na tela)
export const UNIDADES = [
  { valor: "un", nome: "Unidade", simbolo: "un" },
  { valor: "m3", nome: "Metro cúbico (m³)", simbolo: "m³" },
  { valor: "t", nome: "Tonelada (t)", simbolo: "t" },
  { valor: "viagem", nome: "Viagem de caminhão", simbolo: "viagem" },
  { valor: "saco", nome: "Saco", simbolo: "saco" },
  { valor: "hora", nome: "Hora de máquina", simbolo: "h" }
];

export function simboloUnidade(unidade) {
  const u = UNIDADES.find((x) => x.valor === unidade);
  return u ? u.simbolo : "un";
}

// Ex.: "R$ 120,00 / m³"
export function precoPorUnidade(preco, unidade) {
  return `${moeda(preco)} / ${simboloUnidade(unidade)}`;
}

// Ex.: "3 m³", "2 viagem"
export function quantidadeComUnidade(quantidade, unidade) {
  return `${quantidade} ${simboloUnidade(unidade)}`;
}

// Monta o link do WhatsApp (wa.me). Aceita telefone com ou sem máscara e com ou sem o 55.
export function linkWhatsApp(telefone, mensagem) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  const completo = digitos.startsWith("55") && digitos.length >= 12 ? digitos : `55${digitos}`;
  return `https://wa.me/${completo}?text=${encodeURIComponent(mensagem)}`;
}

// Copia um texto; se o navegador bloquear a área de transferência, devolve false
export async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    return false;
  }
}
