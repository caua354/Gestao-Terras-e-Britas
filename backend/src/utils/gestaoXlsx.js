import { gerarXlsx } from "./xlsx.js";
import { dataBR } from "../services/periodo.js";
import {
  ROTULO_TIPO_VENDA, ROTULO_STATUS, ROTULO_ITEM, ROTULO_CATEGORIA, ROTULO_FORMA, ROTULO_CADASTRO, ROTULO_UNIDADE, ROTULO_PROPOSTA
} from "../services/gestao.js";

const num = (v) => Number(v || 0);
const r2 = (n) => Math.round(Number(n) * 100) / 100;
const LIM = 20000; // as fórmulas olham até a linha 20000 de cada aba

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const secao = (texto) => [{ v: texto, secao: true }, { v: "", secao: true }, { v: "", secao: true }];

// Monta todas as abas da planilha de gestão a partir do que "montarGestao" calculou
export function montarAbas(g, { semCache = false } = {}) {
  const ind = g.indicadores;
  const d = g.detalhes;

  // ---------- Resumo (com fórmulas ligadas às outras abas) ----------
  const R = [];
  const pos = {};
  const add = (linha, nome) => { R.push(linha); if (nome) pos[nome] = R.length + 1; }; // +1 porque a linha 1 é o cabeçalho
  const B = (nome) => `B${pos[nome]}`;

  add(["Período", g.periodo.descricao, ""]);
  add(["Gerado em", g.geradoEm, ""]);
  add(["", "", ""]);
  add(secao("VENDAS E RECEBIMENTOS"));
  add(["Total vendido (sem canceladas)", { f: `SUMIFS(Vendas!G2:G${LIM},Vendas!F2:F${LIM},"<>Cancelada")`, v: ind.totalVendido }, ""], "vendido");
  add(["Número de vendas", { f: `COUNTA(Vendas!F2:F${LIM})-COUNTIF(Vendas!F2:F${LIM},"Cancelada")`, v: ind.qtdVendas, tipo: "inteiro" }, ""], "nvendas");
  add(["Ticket médio por venda", { f: `IF(${B("nvendas")}=0,0,${B("vendido")}/${B("nvendas")})`, v: ind.ticketMedio }, ""]);
  add(["   Vendido à vista", { f: `SUMIFS(Vendas!G2:G${LIM},Vendas!E2:E${LIM},"À vista",Vendas!F2:F${LIM},"<>Cancelada")`, v: ind.vendidoAVista }, ""], "avista");
  add(["   Vendido a prazo", { f: `${B("vendido")}-${B("avista")}`, v: ind.vendidoAPrazo }, ""]);
  add(["Recebido de vendas à vista", { f: B("avista"), v: ind.recebidoAVista }, ""], "recavista");
  add(["Recebido em pagamentos de vendas a prazo", { f: `SUMIFS('Pagamentos recebidos'!E2:E${LIM},'Pagamentos recebidos'!G2:G${LIM},"<>Cancelada")`, v: ind.recebidoPagamentos }, ""], "recpag");
  add([{ v: "Total recebido", negrito: true }, { f: `${B("recavista")}+${B("recpag")}`, v: ind.recebido, negrito: true }, ""], "recebido");
  add(["Ainda a receber dos clientes (posição de hoje)", { f: `SUM('Contas a receber'!H2:H${LIM})`, v: ind.aReceberAgora }, plural(ind.qtdContasAbertas, "conta em aberto", "contas em aberto")]);
  add(["   Dos quais já vencidos", { f: `SUMIFS('Contas a receber'!H2:H${LIM},'Contas a receber'!I2:I${LIM},">0")`, v: ind.vencidoAgora }, ""]);
  add(["Vendas canceladas no período", ind.valorCancelado, plural(ind.qtdCanceladas, "venda", "vendas")]);
  add(["", "", ""]);
  add(secao("FATURAMENTO POR TIPO DE ITEM"));
  for (const t of g.faturamentoPorTipo) {
    add([`   ${t.tipo}`, { f: `SUMIFS('Itens vendidos'!J2:J${LIM},'Itens vendidos'!F2:F${LIM},"${t.tipo}",'Itens vendidos'!D2:D${LIM},"<>Cancelada")`, v: t.valor }, { v: t.percentual, tipo: "percentual" }]);
  }
  add(["", "", ""]);
  add(secao("GASTOS"));
  add([{ v: "Total gasto", negrito: true }, { f: `SUM(Gastos!E2:E${LIM})`, v: ind.gasto, negrito: true }, plural(ind.qtdGastos, "lançamento", "lançamentos")], "gasto");
  for (const c of g.gastosPorCategoria) {
    const linha = R.length + 2;
    add([`   ${c.categoria}`, { f: `SUMIFS(Gastos!E2:E${LIM},Gastos!D2:D${LIM},"${c.categoria}")`, v: c.total }, { f: `IF(${B("gasto")}=0,0,B${linha}/${B("gasto")})`, v: c.percentual, tipo: "percentual" }]);
  }
  add(["", "", ""]);
  add(secao("RESULTADO"));
  add([{ v: "Recebido − Gasto (saldo)", negrito: true }, { f: `${B("recebido")}-${B("gasto")}`, v: ind.saldo, negrito: true }, ""]);

  const abaResumo = {
    nome: "Resumo",
    colunas: [{ titulo: `RELATÓRIO DE GESTÃO — ${g.empresa}`, largura: 50 }, { titulo: "Valor", tipo: "moeda", largura: 36 }, { titulo: "Observação", largura: 24 }],
    linhas: R
  };

  // ---------- Evolução ----------
  const pontos = g.evolucao.pontos;
  const abaEvolucao = {
    nome: "Evolução",
    colunas: [
      { titulo: g.evolucao.porDia ? "Dia" : "Mês", largura: 14 }, { titulo: "Nº de vendas", tipo: "inteiro", largura: 14 },
      { titulo: "Vendido", tipo: "moeda", largura: 16 }, { titulo: "Recebido", tipo: "moeda", largura: 16 },
      { titulo: "Gasto", tipo: "moeda", largura: 16 }, { titulo: "Saldo (recebido − gasto)", tipo: "moeda", largura: 22 },
      { titulo: "Saldo acumulado", tipo: "moeda", largura: 18 }
    ],
    linhas: pontos.map((p, i) => {
      const r = i + 2;
      return [p.rotulo, p.vendas, p.vendido, p.recebido, p.gasto, { f: `D${r}-E${r}`, v: p.saldo }, { f: `SUM(F$2:F${r})`, v: p.saldoAcumulado }];
    })
  };

  // ---------- Faturamento por item ----------
  const ultimoItem = g.faturamentoPorItem.length + 1;
  const abaFaturamento = {
    nome: "Faturamento por item",
    colunas: [
      { titulo: "Posição", tipo: "inteiro", largura: 9 }, { titulo: "Item", largura: 32 }, { titulo: "Tipo", largura: 20 }, { titulo: "Unidade", largura: 10 },
      { titulo: "Quantidade vendida", tipo: "numero", largura: 19 }, { titulo: "Preço médio", tipo: "moeda", largura: 15 },
      { titulo: "Valor vendido", tipo: "moeda", largura: 16 }, { titulo: "% do faturamento", tipo: "percentual", largura: 17 }, { titulo: "Nº de vendas", tipo: "inteiro", largura: 13 }
    ],
    linhas: g.faturamentoPorItem.map((x, i) => [
      i + 1, x.item, x.tipo, x.unidade, x.quantidade, x.precoMedio, x.valor,
      { f: `IF(SUM(G$2:G$${ultimoItem})=0,0,G${i + 2}/SUM(G$2:G$${ultimoItem}))`, v: x.percentual, tipo: "percentual" }, x.nVendas
    ])
  };

  // ---------- Gastos detalhados ----------
  const abaGastosResumo = {
    nome: "Gastos detalhados",
    colunas: [
      { titulo: "Agrupamento", largura: 24 }, { titulo: "Nome", largura: 46 }, { titulo: "Lançamentos", tipo: "inteiro", largura: 14 },
      { titulo: "Total gasto", tipo: "moeda", largura: 16 }, { titulo: "% do total gasto", tipo: "percentual", largura: 17 }
    ],
    linhas: [
      ...g.gastosPorCategoria.map((c) => ["Tipo de gasto", c.categoria, c.quantidade, c.total, c.percentual]),
      ...g.gastosPorVinculo.map((v) => [v.grupo, v.nome, v.quantidade, v.total, v.percentual])
    ]
  };

  // ---------- Fluxo de caixa ----------
  const abaFluxo = {
    nome: "Fluxo de caixa",
    colunas: [
      { titulo: "Data", tipo: "datahora", largura: 18 }, { titulo: "Tipo", largura: 10 }, { titulo: "Descrição", largura: 38 },
      { titulo: "Cliente / vínculo", largura: 28 }, { titulo: "Forma", largura: 15 }, { titulo: "Entrada", tipo: "moeda", largura: 15 },
      { titulo: "Saída", tipo: "moeda", largura: 15 }, { titulo: "Saldo acumulado", tipo: "moeda", largura: 18 }
    ],
    linhas: g.detalhes.fluxo.map((f, i) => {
      const r = i + 2;
      return [f.data, f.tipo, f.descricao, f.parte, f.forma, f.entrada || "", f.saida || "", { f: i === 0 ? `F${r}-G${r}` : `H${r - 1}+F${r}-G${r}`, v: f.saldo }];
    })
  };

  // ---------- Contas a receber ----------
  const abaContas = {
    nome: "Contas a receber",
    colunas: [
      { titulo: "Venda nº", tipo: "inteiro", largura: 10 }, { titulo: "Cliente", largura: 28 }, { titulo: "Telefone", largura: 16 },
      { titulo: "Data da venda", tipo: "data", largura: 14 }, { titulo: "Vencimento", tipo: "data", largura: 13 },
      { titulo: "Valor da venda", tipo: "moeda", largura: 16 }, { titulo: "Já pago", tipo: "moeda", largura: 15 },
      { titulo: "Saldo a receber", tipo: "moeda", largura: 17 }, { titulo: "Dias de atraso", tipo: "inteiro", largura: 14 }, { titulo: "Situação", largura: 18 }
    ],
    linhas: g.contasReceber.linhas.map((c) => [c.vendaId, c.cliente, c.telefone, c.data, c.vencimento, c.valor, c.pago, c.saldo, c.atraso, c.faixa])
  };

  // ---------- Ranking de clientes ----------
  const abaRanking = {
    nome: "Ranking de clientes",
    colunas: [
      { titulo: "Posição", tipo: "inteiro", largura: 9 }, { titulo: "Cliente", largura: 30 }, { titulo: "Telefone", largura: 16 },
      { titulo: "Nº de compras", tipo: "inteiro", largura: 15 }, { titulo: "Total comprado", tipo: "moeda", largura: 17 },
      { titulo: "Total pago", tipo: "moeda", largura: 15 }, { titulo: "Saldo devedor", tipo: "moeda", largura: 16 }, { titulo: "Última compra", tipo: "data", largura: 15 }
    ],
    linhas: g.rankingClientes.map((c, i) => [i + 1, c.cliente, c.telefone, c.compras, c.comprado, c.pago, c.saldo, c.ultima])
  };

  // ---------- Dados completos do período ----------
  const abaVendas = {
    nome: "Vendas",
    colunas: [
      { titulo: "Nº", tipo: "inteiro", largura: 7 }, { titulo: "Data", tipo: "datahora", largura: 18 },
      { titulo: "Cliente", largura: 28 }, { titulo: "Telefone", largura: 16 }, { titulo: "Pagamento", largura: 12 },
      { titulo: "Situação", largura: 15 }, { titulo: "Valor total", tipo: "moeda", largura: 15 },
      { titulo: "Já pago", tipo: "moeda", largura: 15 }, { titulo: "Falta pagar", tipo: "moeda", largura: 15 },
      { titulo: "Vencimento", tipo: "data", largura: 13 }, { titulo: "Local de entrega", largura: 28 }, { titulo: "Observação", largura: 30 }
    ],
    linhas: d.vendas.map((v) => {
      const total = num(v.valor_total);
      const pagoV = v.tipo === "a_vista" ? total : num(v.total_pago);
      const falta = v.status === "cancelado" || v.status === "quitado" || v.tipo === "a_vista" ? 0 : r2(Math.max(0, total - pagoV));
      return [v.id, v.data, v.cliente, v.telefone, ROTULO_TIPO_VENDA[v.tipo] || v.tipo, ROTULO_STATUS[v.status] || v.status, total, pagoV, falta, v.vencimento, v.local_entrega, v.observacao];
    })
  };

  const abaItens = {
    nome: "Itens vendidos",
    colunas: [
      { titulo: "Venda nº", tipo: "inteiro", largura: 10 }, { titulo: "Data", tipo: "datahora", largura: 18 },
      { titulo: "Cliente", largura: 28 }, { titulo: "Situação da venda", largura: 17 }, { titulo: "Item", largura: 28 },
      { titulo: "Tipo", largura: 18 }, { titulo: "Unidade", largura: 10 }, { titulo: "Quantidade", tipo: "numero", largura: 12 },
      { titulo: "Preço unitário", tipo: "moeda", largura: 15 }, { titulo: "Subtotal", tipo: "moeda", largura: 15 },
      { titulo: "Retirado em obra?", largura: 17 }
    ],
    linhas: d.itens.map((i) => [
      i.venda_id, i.data, i.cliente, ROTULO_STATUS[i.status] || i.status, i.item, ROTULO_ITEM[i.tipo] || i.tipo,
      ROTULO_UNIDADE[i.unidade] || i.unidade, num(i.quantidade), num(i.preco_unitario),
      r2(num(i.quantidade) * num(i.preco_unitario)), i.de_obra ? "Sim" : "Não"
    ])
  };

  const abaPagamentos = {
    nome: "Pagamentos recebidos",
    colunas: [
      { titulo: "Nº", tipo: "inteiro", largura: 7 }, { titulo: "Venda nº", tipo: "inteiro", largura: 10 },
      { titulo: "Data", tipo: "datahora", largura: 18 }, { titulo: "Cliente", largura: 28 },
      { titulo: "Valor", tipo: "moeda", largura: 15 }, { titulo: "Forma", largura: 15 }, { titulo: "Situação da venda", largura: 17 }
    ],
    linhas: d.pagamentos.map((p) => [p.id, p.venda_id, p.data, p.cliente, num(p.valor), ROTULO_FORMA[p.forma_pagamento] || "", ROTULO_STATUS[p.status] || p.status])
  };

  const abaGastos = {
    nome: "Gastos",
    colunas: [
      { titulo: "Nº", tipo: "inteiro", largura: 7 }, { titulo: "Data", tipo: "data", largura: 13 },
      { titulo: "Descrição", largura: 36 }, { titulo: "Tipo de gasto", largura: 18 }, { titulo: "Valor", tipo: "moeda", largura: 15 },
      { titulo: "Como pagou", largura: 15 }, { titulo: "Equipamento / funcionário / material", largura: 34 },
      { titulo: "Tipo do vínculo", largura: 16 }, { titulo: "Observação", largura: 30 }
    ],
    linhas: d.gastos.map((x) => [
      x.id, x.data, x.descricao, ROTULO_CATEGORIA[x.categoria] || x.categoria, num(x.valor), ROTULO_FORMA[x.forma_pagamento] || "",
      x.vinculo_nome || "", x.vinculo_nome ? ROTULO_CADASTRO[x.vinculo_tipo] || x.vinculo_tipo : "", x.observacao
    ])
  };

  const abaPropostas = {
    nome: "Propostas",
    colunas: [
      { titulo: "Nº", largura: 11 }, { titulo: "Data", tipo: "data", largura: 13 }, { titulo: "Cliente", largura: 28 },
      { titulo: "Título", largura: 30 }, { titulo: "Local da obra", largura: 28 }, { titulo: "Valor", tipo: "moeda", largura: 15 },
      { titulo: "Validade", tipo: "data", largura: 13 }, { titulo: "Situação", largura: 14 }
    ],
    linhas: d.propostas.map((p) => [
      `${String(p.id).padStart(3, "0")}/${String(p.data).slice(0, 4)}`, p.data, p.cliente_nome, p.titulo, p.local_obra,
      num(p.valor_total), p.validade, ROTULO_PROPOSTA[p.status] || p.status
    ])
  };

  // Cadastros completos (não dependem do período)
  const abaClientes = {
    nome: "Cadastro de clientes",
    colunas: [
      { titulo: "Nº", tipo: "inteiro", largura: 7 }, { titulo: "Nome", largura: 30 }, { titulo: "Telefone", largura: 16 },
      { titulo: "Endereço", largura: 34 }, { titulo: "CPF/CNPJ", largura: 20 }, { titulo: "Ativo?", largura: 9 },
      { titulo: "Saldo devedor hoje", tipo: "moeda", largura: 19 }
    ],
    linhas: d.clientes.map((c) => [c.id, c.nome, c.telefone, c.endereco, c.cpf_cnpj, c.ativo === false ? "Não" : "Sim", num(c.saldo_devedor)])
  };

  const abaCatalogo = {
    nome: "Itens do catálogo",
    colunas: [
      { titulo: "Nº", tipo: "inteiro", largura: 7 }, { titulo: "Nome", largura: 30 }, { titulo: "Tipo", largura: 20 },
      { titulo: "Unidade", largura: 10 }, { titulo: "Preço", tipo: "moeda", largura: 15 },
      { titulo: "Estoque atual", tipo: "numero", largura: 14 }, { titulo: "Estoque mínimo", tipo: "numero", largura: 15 },
      { titulo: "Controla estoque?", largura: 17 }, { titulo: "Ativo?", largura: 9 }
    ],
    linhas: d.produtos.map((p) => [
      p.id, p.nome, ROTULO_ITEM[p.tipo] || p.tipo, ROTULO_UNIDADE[p.unidade] || p.unidade, num(p.preco),
      p.controla_estoque ? num(p.quantidade_estoque) : "", p.controla_estoque ? num(p.estoque_minimo) : "",
      p.controla_estoque ? "Sim" : "Não", p.ativo === false ? "Não" : "Sim"
    ])
  };

  return [
    abaResumo, abaEvolucao, abaFaturamento, abaGastosResumo, abaFluxo, abaContas, abaRanking,
    abaVendas, abaItens, abaPagamentos, abaGastos, abaPropostas, abaClientes, abaCatalogo
  ];
}

export function gerarPlanilhaGestao(g, opcoes) {
  return gerarXlsx(montarAbas(g, opcoes), opcoes);
}

export { dataBR };
