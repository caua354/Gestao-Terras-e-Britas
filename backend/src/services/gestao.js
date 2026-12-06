import { pool } from "../db/index.js";
import { hojeSP, arredondar as r2, EMPRESA_NOME } from "../dominio.js";
import { dataBR } from "./periodo.js";

// Datas gravadas com o fuso da sessão do banco voltam para o horário de Brasília (mesmo padrão dos relatórios)
const LOCAL = (coluna) => `to_char((${coluna} AT TIME ZONE current_setting('TimeZone')) AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI:SS')`;

export const ROTULO_TIPO_VENDA = { a_vista: "À vista", fiado: "A prazo" };
export const ROTULO_STATUS = { aberto: "Em aberto", parcial: "Pago em parte", quitado: "Quitado", cancelado: "Cancelada" };
export const ROTULO_ITEM = { material: "Material", servico: "Serviço", locacao: "Locação de máquina" };
export const ROTULO_CATEGORIA = {
  combustivel: "Combustível", manutencao: "Manutenção", funcionarios: "Funcionários",
  pecas: "Peças", materiais: "Materiais", impostos: "Impostos e taxas", outros: "Outros"
};
export const ROTULO_FORMA = { pix: "Pix", dinheiro: "Dinheiro", transferencia: "Transferência", cartao: "Cartão" };
export const ROTULO_CADASTRO = { equipamento: "Equipamento", funcionario: "Funcionário", material: "Material" };
export const ROTULO_UNIDADE = { un: "un", m3: "m³", t: "t", viagem: "viagem", hora: "hora", diaria: "diária", mes: "mês", servico: "serviço" };
export const ROTULO_PROPOSTA = { rascunho: "Rascunho", enviada: "Enviada", aceita: "Aceita", recusada: "Recusada" };

const num = (v) => Number(v || 0);
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// ---------- 1. Leitura do banco (tudo do usuário; o filtro por período é feito depois, em memória) ----------
export async function carregarDados(u) {
  const [vendas, itens, pagamentos, gastos, clientes, produtos] = await Promise.all([
    pool.query(
      `SELECT v.id, v.cliente_id, ${LOCAL("v.data_venda")} AS data, c.nome AS cliente, c.telefone, v.tipo, v.status, v.valor_total,
              COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0) AS total_pago,
              to_char(v.data_vencimento, 'YYYY-MM-DD') AS vencimento, v.local_entrega, v.observacao
       FROM vendas v JOIN clientes c ON c.id = v.cliente_id
       WHERE v.usuario_id = $1 ORDER BY v.data_venda, v.id`, [u]),
    pool.query(
      `SELECT v.id AS venda_id, ${LOCAL("v.data_venda")} AS data, c.nome AS cliente, v.status,
              iv.produto_id, pr.nome AS item, pr.tipo, pr.unidade, iv.quantidade, iv.preco_unitario, iv.de_obra
       FROM itens_venda iv
       JOIN vendas v ON v.id = iv.venda_id
       JOIN clientes c ON c.id = v.cliente_id
       JOIN produtos pr ON pr.id = iv.produto_id
       WHERE v.usuario_id = $1 ORDER BY v.data_venda, v.id, iv.id`, [u]),
    pool.query(
      `SELECT p.id, p.venda_id, ${LOCAL("p.data_pagamento")} AS data, c.nome AS cliente, p.valor, p.forma_pagamento, v.status
       FROM pagamentos p
       JOIN vendas v ON v.id = p.venda_id
       JOIN clientes c ON c.id = v.cliente_id
       WHERE v.usuario_id = $1 ORDER BY p.data_pagamento, p.id`, [u]),
    pool.query(
      `SELECT d.id, to_char(d.data_despesa, 'YYYY-MM-DD') AS data, d.descricao, d.categoria, d.valor, d.forma_pagamento,
              ca.nome AS vinculo_nome, ca.tipo AS vinculo_tipo, d.observacao
       FROM despesas d LEFT JOIN cadastros ca ON ca.id = d.cadastro_id
       WHERE d.usuario_id = $1 ORDER BY d.data_despesa, d.id`, [u]),
    pool.query(
      `SELECT c.id, c.nome, c.telefone, c.endereco, c.cpf_cnpj, c.ativo,
              COALESCE((SELECT SUM(v.valor_total - COALESCE((SELECT SUM(p.valor) FROM pagamentos p WHERE p.venda_id = v.id), 0))
                        FROM vendas v
                        WHERE v.cliente_id = c.id AND v.tipo = 'fiado' AND v.status IN ('aberto', 'parcial')), 0) AS saldo_devedor
       FROM clientes c WHERE c.usuario_id = $1 ORDER BY c.nome`, [u]),
    pool.query(
      `SELECT id, nome, tipo, unidade, preco, quantidade_estoque, estoque_minimo, controla_estoque, ativo
       FROM produtos WHERE usuario_id = $1 ORDER BY nome`, [u])
  ]);

  // Propostas ficam em consulta separada: se algo falhar aqui, o resto do relatório continua funcionando
  let propostas = [];
  try {
    const r = await pool.query(
      `SELECT id, to_char(criado_em, 'YYYY-MM-DD') AS data, cliente_nome, titulo, local_obra, valor_total,
              to_char(validade, 'YYYY-MM-DD') AS validade, status
       FROM propostas WHERE usuario_id = $1 ORDER BY criado_em, id`, [u]);
    propostas = r.rows;
  } catch (err) {
    console.error("Backup: não foi possível ler as propostas:", err.message);
  }

  return {
    vendas: vendas.rows, itens: itens.rows, pagamentos: pagamentos.rows, gastos: gastos.rows,
    clientes: clientes.rows, produtos: produtos.rows, propostas
  };
}

// ---------- 2. Cálculos (função pura: recebe as linhas e o período, devolve tudo organizado) ----------
const diasEntre = (maisRecente, maisAntiga) => Math.round((Date.parse(maisRecente) - Date.parse(maisAntiga)) / 86400000);

function chavesDoPeriodo(porDia, de, ate) {
  const chaves = [];
  if (porDia) {
    for (let d = de; d <= ate; d = new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10)) chaves.push(d);
  } else {
    let [a, m] = de.slice(0, 7).split("-").map(Number);
    const [fa, fm] = ate.slice(0, 7).split("-").map(Number);
    while (a < fa || (a === fa && m <= fm)) {
      chaves.push(`${a}-${String(m).padStart(2, "0")}`);
      m++;
      if (m > 12) { m = 1; a++; }
    }
  }
  return chaves;
}

const rotuloPonto = (chave, porDia) =>
  porDia ? `${chave.slice(8, 10)}/${chave.slice(5, 7)}` : `${MESES[Number(chave.slice(5, 7)) - 1]}/${chave.slice(0, 4)}`;

export function montarGestao(dados, periodo, agora = new Date()) {
  const hoje = hojeSP();
  const { de, ate } = periodo;
  const dentro = (texto) => {
    const d = String(texto || "").slice(0, 10);
    return (!de || d >= de) && (!ate || d <= ate);
  };

  const pago = (v) => (v.tipo === "a_vista" ? num(v.valor_total) : num(v.total_pago));
  const saldoVenda = (v) =>
    v.tipo === "fiado" && (v.status === "aberto" || v.status === "parcial") ? Math.max(0, r2(num(v.valor_total) - num(v.total_pago))) : 0;

  // --- filtros do período ---
  const vendas = dados.vendas.filter((v) => dentro(v.data));
  const validas = vendas.filter((v) => v.status !== "cancelado");
  const canceladas = vendas.filter((v) => v.status === "cancelado");
  const itens = dados.itens.filter((i) => dentro(i.data));
  const itensValidos = itens.filter((i) => i.status !== "cancelado");
  const pagamentos = dados.pagamentos.filter((p) => dentro(p.data));
  const pagamentosValidos = pagamentos.filter((p) => p.status !== "cancelado");
  const gastos = dados.gastos.filter((d) => dentro(d.data));
  const propostas = dados.propostas.filter((p) => dentro(p.data));

  // --- indicadores ---
  const somar = (lista, f) => r2(lista.reduce((t, x) => t + f(x), 0));
  const totalVendido = somar(validas, (v) => num(v.valor_total));
  const vendidoAVista = somar(validas.filter((v) => v.tipo === "a_vista"), (v) => num(v.valor_total));
  const vendidoAPrazo = r2(totalVendido - vendidoAVista);
  const recebidoPagamentos = somar(pagamentosValidos, (p) => num(p.valor));
  const recebido = r2(vendidoAVista + recebidoPagamentos);
  const gasto = somar(gastos, (d) => num(d.valor));

  // --- contas a receber (posição de hoje, independente do período) ---
  const contasLinhas = dados.vendas
    .filter((v) => saldoVenda(v) > 0)
    .map((v) => {
      const atraso = v.vencimento && v.vencimento < hoje ? diasEntre(hoje, v.vencimento) : 0;
      const faixa = !v.vencimento ? "Sem vencimento" : atraso === 0 ? "A vencer" : atraso <= 30 ? "1 a 30 dias" : atraso <= 60 ? "31 a 60 dias" : "Mais de 60 dias";
      return {
        vendaId: v.id, cliente: v.cliente, telefone: v.telefone, data: v.data, vencimento: v.vencimento,
        valor: num(v.valor_total), pago: num(v.total_pago), saldo: saldoVenda(v), atraso, faixa
      };
    })
    .sort((a, b) => b.atraso - a.atraso || String(a.vencimento || "9999").localeCompare(String(b.vencimento || "9999")));
  const ORDEM_FAIXAS = ["A vencer", "Sem vencimento", "1 a 30 dias", "31 a 60 dias", "Mais de 60 dias"];
  const faixas = ORDEM_FAIXAS.map((f) => {
    const l = contasLinhas.filter((c) => c.faixa === f);
    return { faixa: f, quantidade: l.length, valor: somar(l, (c) => c.saldo) };
  });
  const aReceberAgora = somar(contasLinhas, (c) => c.saldo);
  const vencidoAgora = somar(contasLinhas.filter((c) => c.atraso > 0), (c) => c.saldo);

  const indicadores = {
    totalVendido, qtdVendas: validas.length, ticketMedio: validas.length ? r2(totalVendido / validas.length) : 0,
    vendidoAVista, vendidoAPrazo,
    qtdCanceladas: canceladas.length, valorCancelado: somar(canceladas, (v) => num(v.valor_total)),
    recebido, recebidoAVista: vendidoAVista, recebidoPagamentos,
    gasto, qtdGastos: gastos.length, saldo: r2(recebido - gasto),
    aReceberAgora, vencidoAgora, qtdContasAbertas: contasLinhas.length
  };

  // --- evolução (por dia nos períodos curtos, por mês nos longos) ---
  const porDia = ["dia", "semana", "mes"].includes(periodo.chave);
  const chaveDe = (texto) => String(texto).slice(0, porDia ? 10 : 7);
  let inicio = de;
  let fim = ate;
  if (!de) {
    const todas = [...validas.map((v) => v.data), ...pagamentosValidos.map((p) => p.data), ...gastos.map((d) => d.data)].map((t) => String(t).slice(0, 10)).sort();
    inicio = todas[0] || null;
    fim = todas[todas.length - 1] || null;
  }
  const buckets = new Map();
  if (inicio && fim) for (const c of chavesDoPeriodo(porDia, inicio, fim)) buckets.set(c, { chave: c, rotulo: rotuloPonto(c, porDia), vendas: 0, vendido: 0, recebido: 0, gasto: 0 });
  const bucket = (texto) => buckets.get(chaveDe(texto));
  for (const v of validas) {
    const b = bucket(v.data);
    if (!b) continue;
    b.vendas++; b.vendido += num(v.valor_total);
    if (v.tipo === "a_vista") b.recebido += num(v.valor_total);
  }
  for (const p of pagamentosValidos) { const b = bucket(p.data); if (b) b.recebido += num(p.valor); }
  for (const d of gastos) { const b = bucket(d.data); if (b) b.gasto += num(d.valor); }
  let acumulado = 0;
  const pontos = [...buckets.values()].map((b) => {
    const saldo = r2(b.recebido - b.gasto);
    acumulado = r2(acumulado + saldo);
    return { ...b, vendido: r2(b.vendido), recebido: r2(b.recebido), gasto: r2(b.gasto), saldo, saldoAcumulado: acumulado };
  });

  // --- faturamento por item e por tipo ---
  const totalItens = somar(itensValidos, (i) => num(i.quantidade) * num(i.preco_unitario));
  const mapaItens = new Map();
  for (const i of itensValidos) {
    const k = i.produto_id;
    const g = mapaItens.get(k) || { item: i.item, tipo: ROTULO_ITEM[i.tipo] || i.tipo, unidade: ROTULO_UNIDADE[i.unidade] || i.unidade, quantidade: 0, valor: 0, vendas: new Set() };
    g.quantidade += num(i.quantidade); g.valor += num(i.quantidade) * num(i.preco_unitario); g.vendas.add(i.venda_id);
    mapaItens.set(k, g);
  }
  const faturamentoPorItem = [...mapaItens.values()]
    .map((g) => ({
      item: g.item, tipo: g.tipo, unidade: g.unidade, quantidade: r2(g.quantidade), valor: r2(g.valor),
      precoMedio: g.quantidade ? r2(g.valor / g.quantidade) : 0, nVendas: g.vendas.size, percentual: totalItens ? g.valor / totalItens : 0
    }))
    .sort((a, b) => b.valor - a.valor);
  const faturamentoPorTipo = Object.values(ROTULO_ITEM).map((tipo) => {
    const l = faturamentoPorItem.filter((x) => x.tipo === tipo);
    const valor = somar(l, (x) => x.valor);
    return { tipo, valor, itens: l.length, percentual: totalItens ? valor / totalItens : 0 };
  });

  // --- gastos por categoria e por equipamento / funcionário / material ---
  const mapaCat = new Map();
  for (const d of gastos) {
    const g = mapaCat.get(d.categoria) || { categoria: ROTULO_CATEGORIA[d.categoria] || d.categoria, total: 0, quantidade: 0 };
    g.total += num(d.valor); g.quantidade++;
    mapaCat.set(d.categoria, g);
  }
  const gastosPorCategoria = [...mapaCat.values()]
    .map((g) => ({ ...g, total: r2(g.total), percentual: gasto ? g.total / gasto : 0 }))
    .sort((a, b) => b.total - a.total);
  const mapaVinc = new Map();
  for (const d of gastos) {
    const grupo = d.vinculo_nome ? ROTULO_CADASTRO[d.vinculo_tipo] || d.vinculo_tipo : "Geral (sem vínculo)";
    const nome = d.vinculo_nome || "Gastos sem equipamento, funcionário ou material";
    const k = `${grupo}|${nome}`;
    const g = mapaVinc.get(k) || { grupo, nome, total: 0, quantidade: 0 };
    g.total += num(d.valor); g.quantidade++;
    mapaVinc.set(k, g);
  }
  const ORDEM_GRUPOS = ["Equipamento", "Funcionário", "Material", "Geral (sem vínculo)"];
  const gastosPorVinculo = [...mapaVinc.values()]
    .map((g) => ({ ...g, total: r2(g.total), percentual: gasto ? g.total / gasto : 0 }))
    .sort((a, b) => ORDEM_GRUPOS.indexOf(a.grupo) - ORDEM_GRUPOS.indexOf(b.grupo) || b.total - a.total);

  // --- ranking de clientes no período ---
  const mapaCli = new Map();
  for (const v of validas) {
    const g = mapaCli.get(v.cliente_id) || { cliente: v.cliente, telefone: v.telefone, compras: 0, comprado: 0, pago: 0, saldo: 0, ultima: "" };
    g.compras++; g.comprado += num(v.valor_total); g.pago += Math.min(pago(v), num(v.valor_total)); g.saldo += saldoVenda(v);
    if (v.data > g.ultima) g.ultima = v.data;
    mapaCli.set(v.cliente_id, g);
  }
  const rankingClientes = [...mapaCli.values()]
    .map((g) => ({ ...g, comprado: r2(g.comprado), pago: r2(g.pago), saldo: r2(g.saldo) }))
    .sort((a, b) => b.comprado - a.comprado);

  // --- fluxo de caixa ---
  const fluxo = [
    ...validas.filter((v) => v.tipo === "a_vista").map((v) => ({ data: v.data, tipo: "Entrada", descricao: `Venda nº ${v.id} (à vista)`, parte: v.cliente, forma: "", entrada: num(v.valor_total), saida: 0 })),
    ...pagamentosValidos.map((p) => ({ data: p.data, tipo: "Entrada", descricao: `Pagamento da venda nº ${p.venda_id}`, parte: p.cliente, forma: ROTULO_FORMA[p.forma_pagamento] || "", entrada: num(p.valor), saida: 0 })),
    ...gastos.map((d) => ({ data: `${d.data} 23:59:59`, tipo: "Saída", descricao: d.descricao, parte: d.vinculo_nome || ROTULO_CATEGORIA[d.categoria] || d.categoria, forma: ROTULO_FORMA[d.forma_pagamento] || "", entrada: 0, saida: num(d.valor) }))
  ].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  let saldoCorrente = 0;
  for (const f of fluxo) { saldoCorrente = r2(saldoCorrente + f.entrada - f.saida); f.saldo = saldoCorrente; }

  // --- estoque baixo e propostas ---
  const estoqueBaixo = dados.produtos
    .filter((p) => p.controla_estoque && p.ativo !== false && num(p.quantidade_estoque) <= num(p.estoque_minimo))
    .map((p) => ({ item: p.nome, unidade: ROTULO_UNIDADE[p.unidade] || p.unidade, estoque: num(p.quantidade_estoque), minimo: num(p.estoque_minimo) }));
  const resumoPropostas = Object.entries(ROTULO_PROPOSTA).map(([k, rotulo]) => {
    const l = propostas.filter((p) => p.status === k);
    return { status: rotulo, quantidade: l.length, valor: somar(l, (p) => num(p.valor_total)) };
  });

  const geradoEm = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).replace(",", "");

  return {
    empresa: EMPRESA_NOME,
    periodo: { chave: periodo.chave, rotulo: periodo.rotulo, descricao: periodo.descricao, de: periodo.de, ate: periodo.ate, hoje },
    geradoEm,
    indicadores,
    evolucao: { porDia, pontos },
    faturamentoPorItem, faturamentoPorTipo, totalItens,
    gastosPorCategoria, gastosPorVinculo,
    rankingClientes,
    contasReceber: { faixas, linhas: contasLinhas },
    estoqueBaixo,
    propostas: { resumo: resumoPropostas, total: propostas.length },
    // Linhas completas do período (só vão para a planilha, não para o PDF)
    detalhes: { vendas, itens, pagamentos, gastos, fluxo, propostas, clientes: dados.clientes, produtos: dados.produtos }
  };
}

export { dataBR };
