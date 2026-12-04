// ---------- Dinheiro, números e datas ----------

export function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// 6.5 -> "6,5"   |   40 -> "40"   (até 2 casas, sem zeros sobrando)
export function numero(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

export function data(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

// Data de vencimento vem como AAAA-MM-DD (sem hora): não pode sofrer conversão de fuso
export function dataSimples(valor) {
  if (!valor) return "";
  const [ano, mes, dia] = String(valor).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

// Data de hoje no formato AAAA-MM-DD, no fuso do computador
export function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Soma dias a uma data AAAA-MM-DD (sem sofrer com fuso horário)
export function somarDias(iso, dias) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

// ---------- Tipos de item e unidades de medida ----------

export const TIPOS = [
  { valor: "material", nome: "Material", plural: "Materiais", icone: "caminhao", ajuda: "Brita, areia, aterro, cascalho… controla estoque." },
  { valor: "servico", nome: "Serviço", plural: "Serviços", icone: "terreno", ajuda: "Terraplanagem, escavação, caminhão pipa… sem estoque." },
  { valor: "locacao", nome: "Locação de máquina", plural: "Locação de máquinas", icone: "maquina", ajuda: "Retroescavadeira, caminhão pipa e outras, por hora, diária ou viagem." }
];

export function tipoInfo(tipo) {
  return TIPOS.find((t) => t.valor === tipo) || TIPOS[0];
}

// inteira: só aceita números inteiros (não existe meia viagem)
export const UNIDADES = [
  { valor: "un", nome: "Unidade", simbolo: "un", plural: "un", inteira: true },
  { valor: "m3", nome: "Metro cúbico (m³)", simbolo: "m³", plural: "m³", inteira: false },
  { valor: "t", nome: "Tonelada (t)", simbolo: "t", plural: "t", inteira: false },
  { valor: "viagem", nome: "Viagem de caminhão", simbolo: "viagem", plural: "viagens", inteira: true },
  { valor: "hora", nome: "Hora de máquina", simbolo: "h", plural: "h", inteira: false },
  { valor: "diaria", nome: "Diária", simbolo: "diária", plural: "diárias", inteira: true },
  { valor: "mes", nome: "Mês", simbolo: "mês", plural: "meses", inteira: false },
  { valor: "servico", nome: "Serviço fechado", simbolo: "serviço", plural: "serviços", inteira: true }
];

// Unidades sugeridas para cada tipo de item (reduz erro na hora de cadastrar)
export const UNIDADES_POR_TIPO = {
  material: ["m3", "viagem", "t", "un"],
  servico: ["hora", "viagem", "m3", "servico", "diaria"],
  locacao: ["hora", "diaria", "viagem"]
};

export const UNIDADE_PADRAO = { material: "m3", servico: "hora", locacao: "hora" };

export function unidadeInfo(unidade) {
  return UNIDADES.find((u) => u.valor === unidade) || UNIDADES[0];
}

export function simboloUnidade(unidade) {
  return unidadeInfo(unidade).simbolo;
}

export function unidadeInteira(unidade) {
  return unidadeInfo(unidade).inteira;
}

// Ex.: "R$ 120,00 / m³"  ou  "Sob consulta" quando o preço é zero
export function precoPorUnidade(preco, unidade) {
  if (Number(preco) === 0) return "Sob consulta";
  return `${moeda(preco)} / ${simboloUnidade(unidade)}`;
}

// Ex.: "6,5 m³", "1 viagem", "3 viagens"
export function quantidadeComUnidade(quantidade, unidade) {
  const u = unidadeInfo(unidade);
  const nome = Number(quantidade) === 1 ? u.simbolo : u.plural;
  return `${numero(quantidade)} ${nome}`;
}

// Cor da "pilha" de cada material no gráfico de estoque (pelo nome)
export function corMaterial(nome) {
  const n = String(nome || "").toLowerCase();
  if (n.includes("vermelha") || n.includes("saibro")) return "#b5532f";
  if (n.includes("areia")) return "#d9b26f";
  if (n.includes("brita") || n.includes("pedra") || n.includes("rachão") || n.includes("rachao")) return "#8c8c8c";
  if (n.includes("aterro") || n.includes("terra") || n.includes("argila")) return "#7a4a2b";
  if (n.includes("cascalho") || n.includes("pó") || n.includes("po de")) return "#a08a62";
  return "#f2b01e";
}

// Cores fixas para os gráficos de relatório (cada material mantém a mesma cor)
const PALETA = ["#f2b01e", "#8a4b2a", "#5b6770", "#2f6b3a", "#b5532f", "#d9b26f", "#3f6d8c", "#8c8c8c"];
export function corPorIndice(i) {
  return PALETA[i % PALETA.length];
}

// ---------- Situação da venda ----------

export const STATUS_VENDA = {
  aberto: { rotulo: "Em aberto", classe: "badge-aviso" },
  parcial: { rotulo: "Pago em parte", classe: "badge-aviso" },
  quitado: { rotulo: "Quitado", classe: "badge-ok" },
  cancelado: { rotulo: "Cancelada", classe: "badge-neutro" }
};

export function statusVenda(status) {
  return STATUS_VENDA[status] || STATUS_VENDA.aberto;
}

export const FORMAS_PAGAMENTO = [
  { valor: "pix", nome: "Pix" },
  { valor: "dinheiro", nome: "Dinheiro" },
  { valor: "transferencia", nome: "Transferência" },
  { valor: "cartao", nome: "Cartão" }
];

// ---------- Máscaras (evitam digitar errado) ----------

export function mascaraTelefone(valor) {
  const d = String(valor || "").replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function mascaraCpfCnpj(valor) {
  const d = String(valor || "").replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

// ---------- WhatsApp e área de transferência ----------

// Monta o link do WhatsApp (wa.me). Aceita telefone com ou sem máscara e com ou sem o 55.
export function linkWhatsApp(telefone, mensagem) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  const completo = digitos.startsWith("55") && digitos.length >= 12 ? digitos : `55${digitos}`;
  return `https://wa.me/${completo}?text=${encodeURIComponent(mensagem)}`;
}

// Abre só a conversa com o número, sem mensagem pronta
export function linkConversaWhatsApp(telefone) {
  const digitos = String(telefone || "").replace(/\D/g, "");
  const completo = digitos.startsWith("55") && digitos.length >= 12 ? digitos : `55${digitos}`;
  return `https://wa.me/${completo}`;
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

// ---------- Gastos e propostas ----------

export const CATEGORIAS_DESPESA = [
  { valor: "combustivel", nome: "Combustível", icone: "caminhao" },
  { valor: "manutencao", nome: "Manutenção", icone: "maquina" },
  { valor: "funcionarios", nome: "Funcionários", icone: "clientes" },
  { valor: "pecas", nome: "Peças", icone: "itens" },
  { valor: "materiais", nome: "Materiais", icone: "estoque" },
  { valor: "impostos", nome: "Impostos e taxas", icone: "extrato" },
  { valor: "outros", nome: "Outros", icone: "dinheiro" }
];

export function categoriaDespesa(valor) {
  return CATEGORIAS_DESPESA.find((c) => c.valor === valor) || CATEGORIAS_DESPESA[CATEGORIAS_DESPESA.length - 1];
}

export const STATUS_PROPOSTA = {
  rascunho: { rotulo: "Rascunho", classe: "badge-neutro" },
  enviada: { rotulo: "Enviada", classe: "badge-aviso" },
  aceita: { rotulo: "Aceita", classe: "badge-ok" },
  recusada: { rotulo: "Recusada", classe: "badge-erro" }
};

export function statusProposta(status) {
  return STATUS_PROPOSTA[status] || STATUS_PROPOSTA.rascunho;
}

// Cadastros de apoio para anotar gastos
export const TIPOS_CADASTRO = [
  { valor: "equipamento", singular: "equipamento", plural: "Equipamentos", artigo: "do equipamento", icone: "caminhao", exemplo: "Ex.: Caminhão pipa, Retroescavadeira" },
  { valor: "funcionario", singular: "funcionário", plural: "Funcionários", artigo: "do funcionário", icone: "clientes", exemplo: "Ex.: João, motorista" },
  { valor: "material", singular: "material", plural: "Materiais", artigo: "do material", icone: "estoque", exemplo: "Ex.: Diesel, Óleo, Pneu" }
];

// Qual lista de cadastro combina com cada tipo de gasto (para mostrar as opções certas)
export const CADASTRO_POR_CATEGORIA = {
  combustivel: ["equipamento"],
  manutencao: ["equipamento"],
  pecas: ["equipamento"],
  funcionarios: ["funcionario"],
  materiais: ["material"],
  impostos: [],
  outros: ["equipamento", "funcionario", "material"]
};
