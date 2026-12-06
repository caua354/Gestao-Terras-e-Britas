import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { empresa } from "../empresa";
import { moeda, data, dataSimples, mascaraTelefone, mascaraCpfCnpj, quantidadeComUnidade } from "./formatar";

// Gera o PDF da proposta no navegador (sem servidor), pronto para baixar ou compartilhar.

const LARGURA = 595.28;
const ALTURA = 841.89;
const MARGEM = 48;
const UTIL = LARGURA - MARGEM * 2;
const LARANJA = rgb(0.949, 0.549, 0.157);
const PRETO = rgb(0.14, 0.14, 0.14);
const CINZA = rgb(0.37, 0.35, 0.31);
const LINHA = rgb(0.82, 0.79, 0.72);
const FUNDO = rgb(0.953, 0.937, 0.902);

// Fontes padrão do PDF só aceitam caracteres do Latin-1 (acentos do português incluídos)
const EXTRAS = "–—‘’“”•…€";
export function limpar(texto) {
  return String(texto ?? "")
    .replace(/[   ]/g, " ")
    .split("")
    .map((c) => (c === "\n" || c.charCodeAt(0) <= 0xff || EXTRAS.includes(c) ? c : "?"))
    .join("");
}

export function quebrar(texto, fonte, tamanho, largura) {
  const linhas = [];
  for (const paragrafo of limpar(texto).split("\n")) {
    if (!paragrafo.trim()) { linhas.push(""); continue; }
    let atual = "";
    for (const palavra of paragrafo.split(/\s+/)) {
      let p = palavra;
      // palavra maior que a linha: corta em pedaços
      while (fonte.widthOfTextAtSize(p, tamanho) > largura) {
        let corte = p.length - 1;
        while (corte > 1 && fonte.widthOfTextAtSize(p.slice(0, corte), tamanho) > largura) corte--;
        if (atual) { linhas.push(atual); atual = ""; }
        linhas.push(p.slice(0, corte));
        p = p.slice(corte);
      }
      const tentativa = atual ? `${atual} ${p}` : p;
      if (fonte.widthOfTextAtSize(tentativa, tamanho) <= largura) atual = tentativa;
      else { linhas.push(atual); atual = p; }
    }
    if (atual) linhas.push(atual);
  }
  return linhas;
}

export function numeroProposta(p) {
  return `${String(p.id).padStart(3, "0")}/${new Date(p.criado_em).getFullYear()}`;
}

export function nomeArquivoProposta(p) {
  const cliente = String(p.cliente_nome || "cliente")
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "cliente";
  return `Proposta-${numeroProposta(p).replace("/", "-")}-${cliente}.pdf`;
}

export async function carregarLogo(pdf, bytesLogo) {
  try {
    let bytes = bytesLogo;
    if (!bytes) {
      const resp = await fetch(empresa.logo);
      if (!resp.ok) return null;
      bytes = await resp.arrayBuffer();
    }
    return await pdf.embedPng(bytes);
  } catch {
    return null;
  }
}

export async function gerarPdfProposta(p, opcoes = {}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Proposta nº ${numeroProposta(p)} — ${empresa.razaoSocial}`);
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
  function escrever(str, { x = MARGEM, tamanho = 10.5, fonte = normal, cor = PRETO, alinhar = "esq", largura = UTIL, entrelinha = 1.35 } = {}) {
    const linhas = quebrar(str, fonte, tamanho, largura);
    for (const l of linhas) {
      garantir(tamanho * entrelinha);
      y -= tamanho * entrelinha;
      const w = fonte.widthOfTextAtSize(l, tamanho);
      const px = alinhar === "centro" ? x + (largura - w) / 2 : alinhar === "dir" ? x + largura - w : x;
      if (l) pagina.drawText(l, { x: px, y: y + tamanho * 0.2, size: tamanho, font: fonte, color: cor });
    }
  }
  function espaco(n) { y -= n; }
  function secao(titulo) {
    garantir(60);
    espaco(14);
    escrever(titulo, { tamanho: 11.5, fonte: negrito });
    espaco(2);
    pagina.drawLine({ start: { x: MARGEM, y }, end: { x: LARGURA - MARGEM, y }, thickness: 1.6, color: LARANJA });
    espaco(4);
  }

  novaPagina();

  // ---- Cabeçalho: logo à esquerda, dados da empresa à direita ----
  const topo = y;
  let alturaLogo = 0;
  if (logo) {
    const h = 78;
    const w = (logo.width / logo.height) * h;
    pagina.drawImage(logo, { x: MARGEM, y: topo - h, width: w, height: h });
    alturaLogo = h;
  } else {
    escrever(empresa.nomeCompleto, { tamanho: 16, fonte: negrito });
    alturaLogo = topo - y;
    y = topo;
  }
  const xDados = MARGEM + 190;
  const wDados = LARGURA - MARGEM - xDados;
  y = topo - 6;
  escrever(empresa.razaoSocial, { x: xDados, largura: wDados, tamanho: 11.5, fonte: negrito, alinhar: "dir" });
  escrever(`CNPJ: ${empresa.cnpj} · Tel.: ${empresa.telefone}`, { x: xDados, largura: wDados, tamanho: 9.5, cor: CINZA, alinhar: "dir" });
  escrever(empresa.endereco, { x: xDados, largura: wDados, tamanho: 9.5, cor: CINZA, alinhar: "dir" });
  y = Math.min(y, topo - alturaLogo);
  espaco(8); // folga abaixo da logo: a linha laranja nunca encosta nela
  pagina.drawLine({ start: { x: MARGEM, y }, end: { x: LARGURA - MARGEM, y }, thickness: 2.2, color: LARANJA });
  espaco(10);

  // ---- Título e número ----
  escrever((p.titulo || "Proposta comercial").toUpperCase(), { tamanho: 17, fonte: negrito, alinhar: "centro" });
  escrever(`Proposta nº ${numeroProposta(p)}`, { tamanho: 10.5, cor: CINZA, alinhar: "centro" });
  espaco(8);

  // ---- Dados do cliente ----
  const dados = [
    ["Cliente", p.cliente_nome],
    p.cliente_documento ? ["CPF/CNPJ", mascaraCpfCnpj(p.cliente_documento)] : null,
    p.cliente_telefone ? ["WhatsApp", mascaraTelefone(p.cliente_telefone)] : null,
    p.local_obra ? ["Local da obra", p.local_obra] : null,
    ["Data", data(p.criado_em)],
    p.validade ? ["Válida até", dataSimples(p.validade)] : null
  ].filter(Boolean);
  for (const [rot, val] of dados) {
    const linhas = quebrar(val, normal, 10.5, UTIL - 100);
    garantir(linhas.length * 14.5);
    y -= 14.5;
    pagina.drawText(limpar(rot), { x: MARGEM, y: y + 2, size: 10.5, font: negrito, color: PRETO });
    linhas.forEach((l, i) => {
      if (i > 0) y -= 14.5;
      pagina.drawText(l, { x: MARGEM + 100, y: y + 2, size: 10.5, font: normal, color: PRETO });
    });
  }

  // ---- Seções ----
  let n = 1;
  if (p.objeto) { secao(`${n++}. Objeto`); escrever(p.objeto); }

  secao(`${n++}. Equipamentos, serviços e valores`);
  const colunas = [
    { rot: "Descrição", w: UTIL - 90 - 92 - 92, dir: false },
    { rot: "Quantidade", w: 90, dir: true },
    { rot: "Valor unitário", w: 92, dir: true },
    { rot: "Valor total", w: 92, dir: true }
  ];
  function linhaTabela(celulas, { cabecalho = false, total = false } = {}) {
    const fonte = cabecalho || total ? negrito : normal;
    const tam = 10;
    const quebradas = celulas.map((c, i) => quebrar(c, fonte, tam, colunas[i].w - 12));
    const linhas = Math.max(...quebradas.map((q) => q.length), 1);
    const alt = linhas * tam * 1.3 + 10;
    garantir(alt + 2);
    const topoLinha = y;
    if (cabecalho || total) pagina.drawRectangle({ x: MARGEM, y: topoLinha - alt, width: UTIL, height: alt, color: FUNDO });
    let x = MARGEM;
    quebradas.forEach((q, i) => {
      q.forEach((l, k) => {
        const w = fonte.widthOfTextAtSize(l, tam);
        const px = colunas[i].dir ? x + colunas[i].w - 6 - w : x + 6;
        pagina.drawText(l, { x: px, y: topoLinha - 5 - tam * 1.05 - k * tam * 1.3, size: tam, font: fonte, color: PRETO });
      });
      x += colunas[i].w;
    });
    y = topoLinha - alt;
    pagina.drawLine({ start: { x: MARGEM, y }, end: { x: LARGURA - MARGEM, y }, thickness: 0.6, color: LINHA });
  }
  linhaTabela(colunas.map((c) => c.rot), { cabecalho: true });
  for (const i of p.itens || []) {
    linhaTabela([
      i.descricao,
      quantidadeComUnidade(i.quantidade, i.unidade),
      moeda(i.preco_unitario),
      moeda(i.quantidade * i.preco_unitario)
    ]);
  }
  linhaTabela(["VALOR TOTAL", "", "", moeda(p.valor_total)], { total: true });

  if (p.condicoes) { secao(`${n++}. Condições de pagamento`); escrever(p.condicoes); }
  if (p.condicoes_gerais) { secao(`${n++}. Condições gerais`); escrever(p.condicoes_gerais); }
  if (p.observacao) { secao(`${n++}. Observações`); escrever(p.observacao); }

  // ---- Assinaturas (bloco sempre inteiro na mesma página) ----
  garantir(130);
  espaco(58);
  const larg = (UTIL - 40) / 2;
  const blocos = [
    { x: MARGEM, titulo: "CONTRATADA", l1: empresa.razaoSocial, l2: `CNPJ ${empresa.cnpj}` },
    { x: MARGEM + larg + 40, titulo: "CONTRATANTE", l1: p.cliente_nome, l2: p.cliente_documento ? `CPF/CNPJ ${mascaraCpfCnpj(p.cliente_documento)}` : "CPF ou CNPJ" }
  ];
  const yAss = y;
  for (const b of blocos) {
    pagina.drawLine({ start: { x: b.x, y: yAss }, end: { x: b.x + larg, y: yAss }, thickness: 1.2, color: PRETO });
    let yy = yAss;
    const linhas = [[b.titulo, negrito, 10.5], [b.l1, normal, 10], [b.l2, normal, 10]];
    for (const [txt, f, t] of linhas) {
      for (const l of quebrar(txt, f, t, larg)) {
        yy -= t * 1.4;
        pagina.drawText(l, { x: b.x, y: yy + 2, size: t, font: f, color: PRETO });
      }
    }
  }

  // ---- Rodapé em todas as páginas ----
  const paginas = pdf.getPages();
  paginas.forEach((pg, idx) => {
    pg.drawLine({ start: { x: MARGEM, y: MARGEM + 22 }, end: { x: LARGURA - MARGEM, y: MARGEM + 22 }, thickness: 0.6, color: LINHA });
    pg.drawText(limpar(`${empresa.razaoSocial} · CNPJ ${empresa.cnpj} · ${empresa.telefone}`), { x: MARGEM, y: MARGEM + 8, size: 8.5, font: normal, color: CINZA });
    const t = `Página ${idx + 1} de ${paginas.length}`;
    pg.drawText(t, { x: LARGURA - MARGEM - normal.widthOfTextAtSize(t, 8.5), y: MARGEM + 8, size: 8.5, font: normal, color: CINZA });
  });

  return pdf.save();
}

export function baixarArquivo(arquivo) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function baixarPdfProposta(p) {
  const bytes = await gerarPdfProposta(p);
  baixarArquivo(new File([bytes], nomeArquivoProposta(p), { type: "application/pdf" }));
}

// No celular abre a lista de apps (WhatsApp, e-mail…) já com o PDF anexado, sem texto.
// Onde o navegador não permite (computador), baixa o PDF e devolve "baixado".
export async function compartilharPdfProposta(p) {
  const bytes = await gerarPdfProposta(p);
  const arquivo = new File([bytes], nomeArquivoProposta(p), { type: "application/pdf" });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: `Proposta nº ${numeroProposta(p)}` });
      return "compartilhado";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelado";
    }
  }
  baixarArquivo(arquivo);
  return "baixado";
}

// Imprime exatamente o mesmo PDF do botão "Baixar PDF".
// No computador: abre o diálogo de impressão do navegador com o PDF. No celular (ou se o navegador
// bloquear a impressão direta): abre o PDF em outra aba, de onde dá para imprimir ou compartilhar.
export async function imprimirPdfProposta(p) {
  const bytes = await gerarPdfProposta(p);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const celular = /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  const abrirEmAba = () => { window.open(url, "_blank"); setTimeout(() => URL.revokeObjectURL(url), 120000); return "aberto"; };
  if (celular) return abrirEmAba();

  return new Promise((resolve) => {
    const quadro = document.createElement("iframe");
    quadro.setAttribute("aria-hidden", "true");
    quadro.style.cssText = "position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
    let terminou = false;
    const limparDepois = () => setTimeout(() => { quadro.remove(); URL.revokeObjectURL(url); }, 120000);
    const reserva = setTimeout(() => { if (!terminou) { terminou = true; limparDepois(); resolve(abrirEmAba()); } }, 4000);
    quadro.onload = () => {
      if (terminou) return;
      terminou = true;
      clearTimeout(reserva);
      try {
        quadro.contentWindow.focus();
        quadro.contentWindow.print();
        limparDepois();
        resolve("impresso");
      } catch {
        limparDepois();
        resolve(abrirEmAba());
      }
    };
    quadro.src = url;
    document.body.appendChild(quadro);
  });
}
