// Constantes do domínio da Terras e Britas (usadas por várias rotas)
export const EMPRESA_NOME = "Terras e Britas";

// Tipos de item do catálogo: material (com estoque), serviço (terraplanagem, escavação) e locação de máquina
export const TIPOS_ITEM = ["material", "servico", "locacao"];

// Unidades de medida aceitas. "viagem" equivale à "carga" de caminhão do Artefato 2.
export const UNIDADES = ["un", "m3", "t", "viagem", "hora", "diaria", "mes", "servico"];

// Unidades que só aceitam quantidades inteiras (não existe "meia viagem")
export const UNIDADES_INTEIRAS = ["un", "viagem", "diaria", "servico"];

export const FORMAS_PAGAMENTO = ["pix", "dinheiro", "transferencia", "cartao"];

// Status de venda: aberto (nada pago), parcial (pago em parte), quitado e cancelado
export const STATUS_VENDA = ["aberto", "parcial", "quitado", "cancelado"];

// Padrão de unidade por tipo de item
export const UNIDADE_PADRAO = { material: "un", servico: "servico", locacao: "hora" };

export const arredondar = (n) => Math.round(Number(n) * 100) / 100;

// Categorias de gasto (despesas) da empresa
export const TIPOS_CADASTRO = ["equipamento", "funcionario", "material"];
export const CATEGORIAS_DESPESA = ["combustivel", "manutencao", "funcionarios", "pecas", "materiais", "impostos", "outros"];

// Situação de uma proposta (orçamento) enviada ao cliente
export const STATUS_PROPOSTA = ["rascunho", "enviada", "aceita", "recusada"];

export const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

// Data de hoje no horário de Brasília (AAAA-MM-DD), com deslocamento opcional em dias
export function hojeSP(deslocamentoDias = 0) {
  const d = new Date(Date.now() + deslocamentoDias * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

// Soma dias a uma data AAAA-MM-DD
export function somarDiasISO(dataISO, dias) {
  const d = new Date(`${dataISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}
