export function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function data(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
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
