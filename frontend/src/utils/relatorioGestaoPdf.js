import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { empresa } from "../empresa";
import { moeda, numero, hojeISO } from "./formatar";
import { limpar, quebrar, carregarLogo, baixarArquivo } from "./propostaPdf";

// Relatório de gestão em PDF, desenhado no navegador (sem servidor), com as cores do site.
// Recebe o objeto já calculado pela API (GET /backup/relatorio).

const LARGURA = 595.28;
const ALTURA = 841.89;
const MARGEM = 48;
const UTIL = LARGURA - MARGEM * 2;
const LARANJA = rgb(0.949, 0.549, 0.157);
const GRAFITE = rgb(0.17, 0.17, 0.17);
const PRETO = rgb(0.14, 0.14, 0.14);
const CINZA = rgb(0.37, 0.35, 0.31);
const LINHA = rgb(0.82, 0.79, 0.72);
const FUNDO = rgb(0.953, 0.937, 0.902);
const TRILHO = rgb(0.9, 0.88, 0.83);
const VERMELHO = rgb(0.69, 0.18, 0.13);
const VERDE = rgb(0.16, 0.45, 0.27);

const dBR = (iso) => (iso ? `${String(iso).slice(8, 10)}/${String(iso).slice(5, 7)}/${String(iso).slice(0, 4)}` : "");
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const pct = (v) => `${(Number(v || 0) * 100).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

// Números curtos para o eixo do gráfico: 12500 -> "12,5 mil"
function compacto(v) {
  if (v >= 1000000) return `${(v / 1000000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mi`;
  if (v >= 1000) return `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return String(Math.round(v));
}

// Gráfico com até 12 grupos: períodos curtos são agrupados em blocos; períodos longos mostram os últimos 12 meses
function prepararPontos(evolucao) {
  const { pontos, porDia } = evolucao;
  if (pontos.length <= 12) return { pontos, nota: "" };
  if (!porDia) return { pontos: pontos.slice(-12), nota: "Mostrando os últimos 12 meses do período." };
  const tamanho = Math.ceil(pontos.length / 12);
  const grupos = [];
  for (let i = 0; i < pontos.length; i += tamanho) {
    const bloco = pontos.slice(i, i + tamanho);
    grupos.push({
      rotulo: bloco[0].rotulo,
      vendido: bloco.reduce((t, p) => t + p.vendido, 0),
      recebido: bloco.reduce((t, p) => t + p.recebido, 0),
      gasto: bloco.reduce((t, p) => t + p.gasto, 0)
    });
  }
  return { pontos: grupos, nota: `Cada grupo reúne ${tamanho} dias, a partir da data indicada.` };
}

export async function gerarPdfRelatorioGestao(g, opcoes = {}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Relatório de gestão — ${empresa.razaoSocial}`);
  pdf.setAuthor(empresa.razaoSocial);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await carregarLogo(pdf, opcoes.logoBytes);

  let pagina = null;
  let y = 0;
  const RODAPE = 46;

  function novaPagina() {
    pagina = pdf.addPage([LARGURA, ALTURA]);
    y = ALTURA - MARGEM;
  }
  function garantir(altura) {
    if (y - altura < MARGEM + RODAPE) novaPagina();
  }
  function larguraTexto(t, fonte, tamanho) {
    return fonte.widthOfTextAtSize(limpar(t), tamanho);
  }
  // Corta o texto com reticências para caber na largura
  function caber(texto, fonte, tamanho, largura) {
    let t = limpar(texto);
    if (fonte.widthOfTextAtSize(t, tamanho) <= largura) return t;
    while (t.length > 1 && fonte.widthOfTextAtSize(`${t}…`, tamanho) > largura) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }
  function texto(str, x, yy, { tamanho = 10, fonte = normal, cor = PRETO, alinhar = "esq", largura = 0 } = {}) {
    const t = limpar(str);
    const w = fonte.widthOfTextAtSize(t, tamanho);
    const px = alinhar === "dir" ? x + largura - w : alinhar === "centro" ? x + (largura - w) / 2 : x;
    pagina.drawText(t, { x: px, y: yy, size: tamanho, font: fonte, color: cor });
  }
  function paragrafo(str, { tamanho = 9, cor = CINZA, fonte = normal } = {}) {
    for (const l of quebrar(str, fonte, tamanho, UTIL)) {
      garantir(tamanho * 1.5);
      y -= tamanho * 1.4;
      if (l) texto(l, MARGEM, y + tamanho * 0.2, { tamanho, cor, fonte });
    }
  }
  function secao(titulo, subtitulo = "") {
    garantir(90);
    y -= 26;
    texto(titulo, MARGEM, y, { tamanho: 12.5, fonte: negrito, cor: GRAFITE });
    if (subtitulo) texto(subtitulo, MARGEM, y, { tamanho: 8.5, cor: CINZA, alinhar: "dir", largura: UTIL });
    y -= 6;
    pagina.drawLine({ start: { x: MARGEM, y }, end: { x: LARGURA - MARGEM, y }, thickness: 1.6, color: LARANJA });
    y -= 6;
  }

  // ---------- Tabela ----------
  // colunas: [{ t: "Título", w: largura, a: "esq" | "dir" }]  (a soma das larguras = UTIL)
  function tabela(colunas, linhas, { total = null } = {}) {
    const H = 17;
    const cabecalho = () => {
      garantir(H * 2);
      pagina.drawRectangle({ x: MARGEM, y: y - H, width: UTIL, height: H, color: FUNDO });
      let x = MARGEM;
      for (const c of colunas) {
        texto(c.t.toUpperCase(), x + 5, y - 11.5, { tamanho: 7.5, fonte: negrito, cor: CINZA, alinhar: c.a === "dir" ? "dir" : "esq", largura: c.w - 10 });
        x += c.w;
      }
      y -= H;
    };
    const linha = (celulas, { destaque = false } = {}) => {
      if (y - H < MARGEM + RODAPE) { novaPagina(); cabecalho(); }
      if (destaque) pagina.drawRectangle({ x: MARGEM, y: y - H, width: UTIL, height: H, color: FUNDO });
      let x = MARGEM;
      celulas.forEach((c, i) => {
        const col = colunas[i];
        const fonte = destaque || c?.negrito ? negrito : normal;
        const cor = c?.cor || PRETO;
        const str = caber(c && typeof c === "object" ? c.v : c ?? "", fonte, 9, col.w - 10);
        texto(str, x + 5, y - 11.5, { tamanho: 9, fonte, cor, alinhar: col.a === "dir" ? "dir" : "esq", largura: col.w - 10 });
        x += col.w;
      });
      y -= H;
      pagina.drawLine({ start: { x: MARGEM, y }, end: { x: MARGEM + UTIL, y }, thickness: 0.5, color: LINHA });
    };
    cabecalho();
    linhas.forEach((l) => linha(l));
    if (total) linha(total, { destaque: true });
  }

  // ---------- Barras horizontais (valor + porcentagem) ----------
  function barras(itens, { corBarra = LARANJA } = {}) {
    const H = 19;
    const maxPct = Math.max(...itens.map((i) => i.percentual), 0.0001);
    const wRotulo = 150;
    const wTrilho = 190;
    for (const it of itens) {
      garantir(H + 2);
      const base = y - H + 5;
      texto(caber(it.rotulo, normal, 9, wRotulo - 6), MARGEM, base, { tamanho: 9 });
      const xT = MARGEM + wRotulo;
      pagina.drawRectangle({ x: xT, y: base - 2, width: wTrilho, height: 9, color: TRILHO });
      if (it.percentual > 0) pagina.drawRectangle({ x: xT, y: base - 2, width: Math.max(2, (it.percentual / maxPct) * wTrilho), height: 9, color: corBarra });
      const xV = xT + wTrilho + 8;
      texto(moeda(it.valor), xV, base, { tamanho: 9, fonte: negrito, alinhar: "dir", largura: MARGEM + UTIL - xV - 44 });
      texto(pct(it.percentual), MARGEM + UTIL - 40, base, { tamanho: 8.5, cor: CINZA, alinhar: "dir", largura: 40 });
      y -= H;
    }
  }

  // ---------- Cartões de indicadores ----------
  function cartoes(lista) {
    const gap = 10;
    const w = (UTIL - gap * 2) / 3;
    const h = 70;
    for (let i = 0; i < lista.length; i += 3) {
      garantir(h + 8);
      const topo = y;
      lista.slice(i, i + 3).forEach((c, j) => {
        const x = MARGEM + j * (w + gap);
        pagina.drawRectangle({ x, y: topo - h, width: w, height: h, color: FUNDO });
        pagina.drawRectangle({ x, y: topo - h, width: 3.5, height: h, color: c.faixa || LARANJA });
        texto(c.titulo.toUpperCase(), x + 12, topo - 15, { tamanho: 7.5, fonte: negrito, cor: CINZA });
        texto(c.valor, x + 12, topo - 37, { tamanho: 15.5, fonte: negrito, cor: c.corValor || PRETO });
        [].concat(c.sub || []).forEach((linhaSub, k) => texto(caber(linhaSub, normal, 7.5, w - 20), x + 12, topo - 52 - k * 10, { tamanho: 7.5, cor: CINZA }));
      });
      y = topo - h - 10;
    }
  }

  // ---------- Gráfico de barras agrupadas ----------
  function grafico(evolucao) {
    const { pontos, nota } = prepararPontos(evolucao);
    const altura = 150;
    garantir(altura + 56);
    if (!pontos.length || pontos.every((p) => !p.vendido && !p.recebido && !p.gasto)) { paragrafo("Sem movimentação neste período."); return; }

    const series = [
      { chave: "vendido", nome: "Vendido", cor: LARANJA },
      { chave: "recebido", nome: "Recebido", cor: GRAFITE },
      { chave: "gasto", nome: "Gasto", cor: VERMELHO }
    ];
    // legenda
    let xl = MARGEM;
    series.forEach((s) => {
      pagina.drawRectangle({ x: xl, y: y - 11, width: 9, height: 9, color: s.cor });
      texto(s.nome, xl + 13, y - 10, { tamanho: 8.5, cor: CINZA });
      xl += 13 + larguraTexto(s.nome, normal, 8.5) + 18;
    });
    y -= 20;

    const esq = MARGEM + 44;
    const larg = UTIL - 44;
    const topo = y;
    const base = y - altura;
    const maximo = Math.max(1, ...pontos.flatMap((p) => series.map((s) => p[s.chave])));
    // grade com 4 linhas
    for (let i = 0; i <= 4; i++) {
      const yy = base + ((topo - base) * i) / 4;
      pagina.drawLine({ start: { x: esq, y: yy }, end: { x: esq + larg, y: yy }, thickness: 0.4, color: i === 0 ? CINZA : LINHA });
      texto(compacto((maximo * i) / 4), MARGEM, yy - 3, { tamanho: 7.5, cor: CINZA, alinhar: "dir", largura: 38 });
    }
    const wGrupo = larg / pontos.length;
    const wBarra = Math.min(16, (wGrupo * 0.78) / series.length);
    const passo = pontos.length > 8 ? Math.ceil(pontos.length / 8) : 1;
    pontos.forEach((p, i) => {
      const x0 = esq + i * wGrupo + (wGrupo - wBarra * series.length) / 2;
      series.forEach((s, k) => {
        const hBarra = (p[s.chave] / maximo) * (topo - base);
        if (hBarra > 0) pagina.drawRectangle({ x: x0 + k * wBarra, y: base, width: wBarra - 1, height: Math.max(hBarra, 0.8), color: s.cor });
      });
      if (i % passo === 0) texto(p.rotulo, esq + i * wGrupo, base - 11, { tamanho: 7.5, cor: CINZA, alinhar: "centro", largura: wGrupo });
    });
    y = base - 18;
    if (nota) paragrafo(nota, { tamanho: 8 });
  }

  // =================== MONTAGEM ===================
  novaPagina();
  const ind = g.indicadores;

  // ---- Cabeçalho: logo à esquerda, dados da empresa à direita ----
  const topoCab = y;
  let alturaLogo = 0;
  if (logo) {
    const h = 66;
    const w = (logo.width / logo.height) * h;
    pagina.drawImage(logo, { x: MARGEM, y: topoCab - h, width: w, height: h });
    alturaLogo = h;
  } else {
    texto(empresa.nomeCompleto, MARGEM, topoCab - 18, { tamanho: 16, fonte: negrito });
    alturaLogo = 28;
  }
  const xDados = MARGEM + 190;
  const wDados = LARGURA - MARGEM - xDados;
  texto(empresa.razaoSocial, xDados, topoCab - 14, { tamanho: 11.5, fonte: negrito, alinhar: "dir", largura: wDados });
  texto(`CNPJ: ${empresa.cnpj} · Tel.: ${empresa.telefone}`, xDados, topoCab - 28, { tamanho: 9.5, cor: CINZA, alinhar: "dir", largura: wDados });
  texto(empresa.endereco, xDados, topoCab - 41, { tamanho: 9.5, cor: CINZA, alinhar: "dir", largura: wDados });
  y = topoCab - alturaLogo - 8; // a linha fica abaixo da logo, sem encostar
  pagina.drawLine({ start: { x: MARGEM, y }, end: { x: LARGURA - MARGEM, y }, thickness: 2.2, color: LARANJA });
  y -= 10;

  // ---- Título ----
  y -= 18;
  texto("RELATÓRIO DE GESTÃO", MARGEM, y, { tamanho: 18, fonte: negrito, alinhar: "centro", largura: UTIL });
  y -= 15;
  texto(`Período: ${g.periodo.descricao}`, MARGEM, y, { tamanho: 10.5, cor: CINZA, alinhar: "centro", largura: UTIL });
  y -= 13;
  texto(`Gerado em ${g.geradoEm}`, MARGEM, y, { tamanho: 8.5, cor: CINZA, alinhar: "centro", largura: UTIL });
  y -= 14;

  // ---- Indicadores ----
  cartoes([
    { titulo: "Total vendido", valor: moeda(ind.totalVendido), sub: [`à vista ${moeda(ind.vendidoAVista)}`, `a prazo ${moeda(ind.vendidoAPrazo)}`] },
    { titulo: "Total recebido", valor: moeda(ind.recebido), sub: [`vendas à vista ${moeda(ind.recebidoAVista)}`, `pagamentos a prazo ${moeda(ind.recebidoPagamentos)}`], faixa: GRAFITE },
    { titulo: "Total gasto", valor: moeda(ind.gasto), sub: plural(ind.qtdGastos, "lançamento", "lançamentos"), faixa: VERMELHO },
    { titulo: "Saldo do período", valor: moeda(ind.saldo), sub: "recebido menos gasto", corValor: ind.saldo < 0 ? VERMELHO : VERDE, faixa: ind.saldo < 0 ? VERMELHO : VERDE },
    { titulo: "A receber hoje", valor: moeda(ind.aReceberAgora), sub: [plural(ind.qtdContasAbertas, "conta em aberto", "contas em aberto"), `${moeda(ind.vencidoAgora)} já vencido`], faixa: GRAFITE },
    { titulo: "Ticket médio", valor: moeda(ind.ticketMedio), sub: [plural(ind.qtdVendas, "venda", "vendas")].concat(ind.qtdCanceladas ? [plural(ind.qtdCanceladas, "venda cancelada", "vendas canceladas")] : []) }
  ]);

  // ---- Evolução ----
  secao("Evolução no período", g.evolucao.porDia ? "por dia" : "por mês");
  y -= 4;
  grafico(g.evolucao);

  // ---- Faturamento ----
  secao("Faturamento detalhado", "o que foi vendido");
  y -= 2;
  barras(g.faturamentoPorTipo.filter((t) => t.valor > 0).map((t) => ({ rotulo: t.tipo, valor: t.valor, percentual: t.percentual })));
  if (!g.faturamentoPorItem.length) {
    paragrafo("Nenhuma venda no período.");
  } else {
    y -= 8;
    const MAX = 14;
    const top = g.faturamentoPorItem.slice(0, MAX);
    const resto = g.faturamentoPorItem.slice(MAX);
    const linhas = top.map((x) => [x.item, x.tipo, `${numero(x.quantidade)} ${x.unidade}`, moeda(x.precoMedio), moeda(x.valor), pct(x.percentual)]);
    if (resto.length) {
      const v = resto.reduce((t, x) => t + x.valor, 0);
      linhas.push([`Outros (${plural(resto.length, "item", "itens")})`, "", "", "", moeda(v), pct(g.totalItens ? v / g.totalItens : 0)]);
    }
    tabela(
      [{ t: "Item", w: 138 }, { t: "Tipo", w: 108 }, { t: "Qtd. vendida", w: 76, a: "dir" }, { t: "Preço médio", w: 68, a: "dir" }, { t: "Valor", w: 68, a: "dir" }, { t: "%", w: UTIL - 458, a: "dir" }],
      linhas,
      { total: ["Total dos itens vendidos", "", "", "", moeda(g.totalItens), "100%"] }
    );
  }

  // ---- Gastos ----
  secao("Gastos detalhados", "para onde foi o dinheiro");
  y -= 2;
  if (!g.gastosPorCategoria.length) {
    paragrafo("Nenhum gasto lançado no período.");
  } else {
    texto("POR TIPO DE GASTO", MARGEM, y - 8, { tamanho: 7.5, fonte: negrito, cor: CINZA });
    y -= 12;
    barras(g.gastosPorCategoria.map((c) => ({ rotulo: `${c.categoria} (${c.quantidade})`, valor: c.total, percentual: c.percentual })), { corBarra: VERMELHO });
    y -= 8;
    texto("POR EQUIPAMENTO, FUNCIONÁRIO E MATERIAL", MARGEM, y - 8, { tamanho: 7.5, fonte: negrito, cor: CINZA });
    y -= 14;
    tabela(
      [{ t: "Grupo", w: 100 }, { t: "Nome", w: 230 }, { t: "Lançamentos", w: 62, a: "dir" }, { t: "Total gasto", w: 66, a: "dir" }, { t: "%", w: UTIL - 458, a: "dir" }],
      g.gastosPorVinculo.slice(0, 22).map((v) => [v.grupo, v.nome, String(v.quantidade), moeda(v.total), pct(v.percentual)]),
      { total: ["Total gasto", "", String(ind.qtdGastos), moeda(ind.gasto), "100%"] }
    );
    if (g.gastosPorVinculo.length > 22) paragrafo(`Mostrando 22 de ${g.gastosPorVinculo.length} linhas. A planilha traz a lista completa.`, { tamanho: 8 });
  }

  // ---- Clientes ----
  secao("Ranking de clientes", "quem mais comprou no período");
  y -= 2;
  if (!g.rankingClientes.length) paragrafo("Nenhuma venda no período.");
  else {
    tabela(
      [{ t: "#", w: 22 }, { t: "Cliente", w: 160 }, { t: "Compras", w: 52, a: "dir" }, { t: "Total comprado", w: 92, a: "dir" }, { t: "Total pago", w: 82, a: "dir" }, { t: "Saldo devedor", w: UTIL - 408, a: "dir" }],
      g.rankingClientes.slice(0, 10).map((c, i) => [String(i + 1), c.cliente, String(c.compras), moeda(c.comprado), moeda(c.pago), { v: moeda(c.saldo), cor: c.saldo > 0 ? VERMELHO : PRETO }])
    );
  }

  // ---- Contas a receber ----
  secao("Contas a receber", "posição de hoje, de todas as vendas a prazo em aberto");
  y -= 2;
  if (!g.contasReceber.linhas.length) paragrafo("Nenhuma conta em aberto. Tudo recebido!");
  else {
    tabela(
      [{ t: "Situação", w: 150 }, { t: "Contas", w: 80, a: "dir" }, { t: "Valor a receber", w: UTIL - 230, a: "dir" }],
      g.contasReceber.faixas.filter((f) => f.quantidade > 0).map((f) => [f.faixa, String(f.quantidade), moeda(f.valor)]),
      { total: ["Total a receber", String(g.contasReceber.linhas.length), moeda(ind.aReceberAgora)] }
    );
    y -= 10;
    texto("CONTAS MAIS ATRASADAS", MARGEM, y - 8, { tamanho: 7.5, fonte: negrito, cor: CINZA });
    y -= 14;
    tabela(
      [{ t: "Cliente", w: 180 }, { t: "Venda", w: 44, a: "dir" }, { t: "Vencimento", w: 74, a: "dir" }, { t: "Atraso", w: 70, a: "dir" }, { t: "Saldo", w: UTIL - 368, a: "dir" }],
      g.contasReceber.linhas.slice(0, 12).map((c) => [
        c.cliente, `nº ${c.vendaId}`, c.vencimento ? dBR(c.vencimento) : "—",
        { v: c.atraso > 0 ? plural(c.atraso, "dia", "dias") : "no prazo", cor: c.atraso > 0 ? VERMELHO : PRETO }, moeda(c.saldo)
      ])
    );
    if (g.contasReceber.linhas.length > 12) paragrafo(`Mostrando 12 de ${g.contasReceber.linhas.length} contas. A planilha traz a lista completa.`, { tamanho: 8 });
  }

  // ---- Propostas e estoque ----
  if (g.propostas.total > 0) {
    secao("Propostas do período");
    y -= 2;
    tabela(
      [{ t: "Situação", w: 150 }, { t: "Propostas", w: 90, a: "dir" }, { t: "Valor", w: UTIL - 240, a: "dir" }],
      g.propostas.resumo.filter((p) => p.quantidade > 0).map((p) => [p.status, String(p.quantidade), moeda(p.valor)])
    );
  }
  if (g.estoqueBaixo.length) {
    secao("Estoque baixo", "itens que precisam de reposição");
    y -= 2;
    tabela(
      [{ t: "Item", w: 250 }, { t: "Em estoque", w: 120, a: "dir" }, { t: "Mínimo", w: UTIL - 370, a: "dir" }],
      g.estoqueBaixo.slice(0, 15).map((e) => [e.item, `${numero(e.estoque)} ${e.unidade}`, `${numero(e.minimo)} ${e.unidade}`])
    );
  }

  y -= 14;
  paragrafo("Vendas e recebimentos seguem a data de cada lançamento. Os valores a receber mostram a posição de hoje, independentemente do período escolhido. Para ver todos os lançamentos, baixe a planilha de gestão.", { tamanho: 8 });

  // ---- Rodapé em todas as páginas ----
  const paginas = pdf.getPages();
  paginas.forEach((pg, idx) => {
    pg.drawLine({ start: { x: MARGEM, y: MARGEM + 22 }, end: { x: LARGURA - MARGEM, y: MARGEM + 22 }, thickness: 0.6, color: LINHA });
    pg.drawText(limpar(`${empresa.razaoSocial} · Relatório de gestão · ${g.periodo.rotulo}`), { x: MARGEM, y: MARGEM + 8, size: 8.5, font: normal, color: CINZA });
    const t = `Página ${idx + 1} de ${paginas.length}`;
    pg.drawText(t, { x: LARGURA - MARGEM - normal.widthOfTextAtSize(t, 8.5), y: MARGEM + 8, size: 8.5, font: normal, color: CINZA });
  });

  return pdf.save();
}

export async function baixarRelatorioGestaoPdf(g) {
  const bytes = await gerarPdfRelatorioGestao(g);
  baixarArquivo(new File([bytes], `Relatorio-de-gestao-${g.periodo.chave}-${hojeISO()}.pdf`, { type: "application/pdf" }));
}
