import { moeda, numero, somarDias, corPorIndice } from "./formatar";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

function partes(iso) {
  const [a, m, d] = iso.split("-").map(Number);
  return { a, m, d };
}

// Rótulo curto de cada barra do gráfico
export function rotuloPeriodo(periodo, chave) {
  const { a, m, d } = partes(chave);
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  if (periodo === "mes") return `${MESES[m - 1]}/${String(a).slice(2)}`;
  if (periodo === "semana") return `sem ${dd}/${mm}`;
  return `${dd}/${mm}`;
}

// Rótulo por extenso (tabelas e dicas)
export function rotuloLongo(periodo, chave) {
  const { a, m, d } = partes(chave);
  const dd = String(d).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  if (periodo === "mes") return `${MESES[m - 1]} de ${a}`;
  if (periodo === "semana") return `Semana de ${dd}/${mm}/${a}`;
  return `${dd}/${mm}/${a}`;
}

// Todas as barras do período (inclusive as sem venda, que ficam zeradas)
export function gerarPeriodos(periodo, de, ate) {
  const chaves = [];
  if (periodo === "dia") {
    for (let c = de; c <= ate; c = somarDias(c, 1)) chaves.push(c);
  } else if (periodo === "semana") {
    const { a, m, d } = partes(de);
    const dow = new Date(Date.UTC(a, m - 1, d)).getUTCDay();
    let c = somarDias(de, -((dow + 6) % 7)); // volta até a segunda-feira
    for (; c <= ate; c = somarDias(c, 7)) chaves.push(c);
  } else {
    const { a, m } = partes(de);
    let ano = a;
    let mes = m;
    for (;;) {
      const c = `${ano}-${String(mes).padStart(2, "0")}-01`;
      if (c > ate) break;
      chaves.push(c);
      mes += 1;
      if (mes > 12) { mes = 1; ano += 1; }
    }
  }
  return chaves.map((chave) => ({ chave, rotulo: rotuloPeriodo(periodo, chave) }));
}

// Materiais que apareceram no relatório, cada um com sua cor fixa
export function listarMateriais(linhas) {
  const mapa = new Map();
  for (const l of linhas) {
    if (!mapa.has(l.produto_id)) {
      mapa.set(l.produto_id, { id: l.produto_id, nome: l.produto_nome, unidade: l.unidade, tipo: l.tipo });
    }
  }
  return [...mapa.values()]
    .sort((x, y) => x.id - y.id)
    .map((p, i) => ({ ...p, cor: corPorIndice(i) }));
}

// Valores prontos para o gráfico: { [período]: { [materialId]: número } }
export function montarValores(linhas, metrica, materialId) {
  const valores = {};
  for (const l of linhas) {
    if (materialId && l.produto_id !== materialId) continue;
    if (!valores[l.periodo]) valores[l.periodo] = {};
    valores[l.periodo][l.produto_id] = (valores[l.periodo][l.produto_id] || 0) + (metrica === "quantidade" ? l.quantidade : l.valor);
  }
  return valores;
}

// R$ 1,5 mil / R$ 2 mi (para os números do eixo do gráfico)
export function moedaCompacta(v) {
  if (v >= 1000000) return `R$ ${numero(v / 1000000)} mi`;
  if (v >= 1000) return `R$ ${numero(v / 1000)} mil`;
  return `R$ ${numero(v)}`;
}

export function formatoValor(v, compacto = false) {
  return compacto ? moedaCompacta(v) : moeda(v);
}

// Atalhos de período (quantos dias, semanas ou meses mostrar)
export const PRESETS = {
  dia: [{ r: "7 dias", n: 7 }, { r: "14 dias", n: 14 }, { r: "30 dias", n: 30 }],
  semana: [{ r: "4 semanas", n: 4 }, { r: "8 semanas", n: 8 }, { r: "12 semanas", n: 12 }],
  mes: [{ r: "3 meses", n: 3 }, { r: "6 meses", n: 6 }, { r: "12 meses", n: 12 }]
};

export function inicioDoPeriodo(periodo, n, hoje) {
  if (periodo === "dia") return somarDias(hoje, -(n - 1));
  if (periodo === "semana") return somarDias(hoje, -(n * 7 - 1));
  let [a, m] = hoje.split("-").map(Number);
  m -= n - 1;
  while (m < 1) { m += 12; a -= 1; }
  return `${a}-${String(m).padStart(2, "0")}-01`;
}
