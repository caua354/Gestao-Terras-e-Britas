// Constantes do domínio da Terras e Britas (usadas por várias rotas)
export const EMPRESA_NOME = "Terras e Britas";

// Tipos de item do catálogo: material (com estoque), serviço (terraplanagem, escavação) e locação de máquina
export const TIPOS_ITEM = ["material", "servico", "locacao"];

// Unidades de medida aceitas. "viagem" equivale à "carga" de caminhão do Artefato 2.
export const UNIDADES = ["un", "m3", "t", "viagem", "saco", "hora", "diaria", "servico"];

// Unidades que só aceitam quantidades inteiras (não existe "meio saco" nem "meia viagem")
export const UNIDADES_INTEIRAS = ["un", "saco", "viagem", "diaria", "servico"];

export const FORMAS_PAGAMENTO = ["pix", "dinheiro", "transferencia", "cartao"];

// Status de venda: aberto (nada pago), parcial (pago em parte), quitado e cancelado
export const STATUS_VENDA = ["aberto", "parcial", "quitado", "cancelado"];

// Padrão de unidade por tipo de item
export const UNIDADE_PADRAO = { material: "un", servico: "servico", locacao: "hora" };

export const arredondar = (n) => Math.round(Number(n) * 100) / 100;
