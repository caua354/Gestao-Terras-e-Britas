import { hojeSP, somarDiasISO } from "../dominio.js";

// Períodos que o comerciante pode escolher para o relatório de gestão.
// "mes" = últimos 30 dias; "3meses", "6meses" e "ano" voltam no calendário (3, 6 e 12 meses).
export const PERIODOS = {
  dia: "Hoje",
  semana: "Últimos 7 dias",
  mes: "Últimos 30 dias",
  "3meses": "Últimos 3 meses",
  "6meses": "Últimos 6 meses",
  ano: "Último ano",
  tudo: "Todo o período"
};

// Recua N meses mantendo o dia (ou o último dia do mês, se o mês de destino for mais curto)
function recuarMeses(dataISO, n) {
  const [a, m, d] = dataISO.split("-").map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 - n, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimoDia));
  return alvo.toISOString().slice(0, 10);
}

export function dataBR(iso) {
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
}

// Devolve { chave, rotulo, de, ate, descricao } ou null se a chave não existir
export function resolverPeriodo(chave = "tudo", hoje = hojeSP()) {
  if (!Object.hasOwn(PERIODOS, chave)) return null;
  const rotulo = PERIODOS[chave];
  let de = null;
  let ate = hoje;
  if (chave === "dia") de = hoje;
  else if (chave === "semana") de = somarDiasISO(hoje, -6);
  else if (chave === "mes") de = somarDiasISO(hoje, -29);
  else if (chave === "3meses") de = somarDiasISO(recuarMeses(hoje, 3), 1);
  else if (chave === "6meses") de = somarDiasISO(recuarMeses(hoje, 6), 1);
  else if (chave === "ano") de = somarDiasISO(recuarMeses(hoje, 12), 1);
  else ate = null; // tudo
  const descricao = de ? (de === ate ? `${rotulo} (${dataBR(de)})` : `${rotulo} (${dataBR(de)} a ${dataBR(ate)})`) : rotulo;
  return { chave, rotulo, de, ate, descricao };
}
