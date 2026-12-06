// Gerador mínimo de planilhas .xlsx, SEM bibliotecas externas.
// Um .xlsx é um arquivo .zip com alguns XMLs dentro; aqui montamos o zip e os XMLs à mão
// (só usa o módulo "zlib" que já vem com o Node). Assim o back-end não ganha nenhuma dependência nova.
//
// Uso:
//   const buffer = gerarXlsx([
//     { nome: "Vendas",
//       colunas: [{ titulo: "Data", tipo: "data", largura: 14 }, { titulo: "Valor", tipo: "moeda" }],
//       linhas: [["2026-11-30", 150.5], ...] }
//   ]);
//
// Tipos de coluna: "texto" (padrão), "numero", "moeda", "data" (AAAA-MM-DD), "datahora" (AAAA-MM-DD HH:MM:SS)

import { deflateRawSync } from "node:zlib";

// ---------- ZIP ----------

const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function montarZip(arquivos) {
  const partes = [];
  const central = [];
  let deslocamento = 0;

  for (const { caminho, conteudo } of arquivos) {
    const nome = Buffer.from(caminho, "utf8");
    const dados = Buffer.from(conteudo, "utf8");
    const comprimido = deflateRawSync(dados);
    const crc = crc32(dados);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); // assinatura do cabeçalho local
    local.writeUInt16LE(20, 4); // versão necessária
    local.writeUInt16LE(0x0800, 6); // nomes em UTF-8
    local.writeUInt16LE(8, 8); // método: deflate
    local.writeUInt16LE(0, 10); // hora
    local.writeUInt16LE(0x21, 12); // data (01/01/1980)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nome.length, 26);
    local.writeUInt16LE(0, 28);

    const entradaCentral = Buffer.alloc(46);
    entradaCentral.writeUInt32LE(0x02014b50, 0);
    entradaCentral.writeUInt16LE(20, 4); // versão que criou
    entradaCentral.writeUInt16LE(20, 6); // versão necessária
    entradaCentral.writeUInt16LE(0x0800, 8);
    entradaCentral.writeUInt16LE(8, 10);
    entradaCentral.writeUInt16LE(0, 12);
    entradaCentral.writeUInt16LE(0x21, 14);
    entradaCentral.writeUInt32LE(crc, 16);
    entradaCentral.writeUInt32LE(comprimido.length, 20);
    entradaCentral.writeUInt32LE(dados.length, 24);
    entradaCentral.writeUInt16LE(nome.length, 28);
    entradaCentral.writeUInt32LE(deslocamento, 42);

    partes.push(local, nome, comprimido);
    central.push(entradaCentral, nome);
    deslocamento += local.length + nome.length + comprimido.length;
  }

  const diretorio = Buffer.concat(central);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(arquivos.length, 8);
  fim.writeUInt16LE(arquivos.length, 10);
  fim.writeUInt32LE(diretorio.length, 12);
  fim.writeUInt32LE(deslocamento, 16);

  return Buffer.concat([...partes, diretorio, fim]);
}

// ---------- XML ----------

// Remove caracteres que o XML não aceita e escapa os especiais
function escapar(texto) {
  return String(texto)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Número da coluna -> letra (0 = A, 25 = Z, 26 = AA)
function letraColuna(i) {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

// "2026-11-30" ou "2026-11-30 14:25:00" -> número de série do Excel
function serialExcel(texto) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(String(texto));
  if (!m) return null;
  const [, a, mes, d, h = 0, mi = 0, s = 0] = m;
  const dias = (Date.UTC(Number(a), Number(mes) - 1, Number(d)) - Date.UTC(1899, 11, 30)) / 86400000;
  return dias + (Number(h) * 3600 + Number(mi) * 60 + Number(s)) / 86400;
}

// Estilos (índices usados em s="…" de cada célula)
const ESTILO = { padrao: 0, cabecalho: 1, moeda: 2, numero: 3, data: 4, datahora: 5, negrito: 6, negritoMoeda: 7, percentual: 8, inteiro: 9, secao: 10 };

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="4">
<numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00"/>
<numFmt numFmtId="165" formatCode="dd/mm/yyyy"/>
<numFmt numFmtId="166" formatCode="dd/mm/yyyy\\ hh:mm"/>
<numFmt numFmtId="167" formatCode="0.0%"/>
</numFmts>
<fonts count="2">
<font><sz val="11"/><name val="Calibri"/></font>
<font><b/><sz val="11"/><name val="Calibri"/></font>
</fonts>
<fills count="4">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF2B01E"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFBEBC8"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="2">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left/><right/><top/><bottom style="thin"><color rgb="FF2B2B2B"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="11">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf>
<xf numFmtId="166" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
<xf numFmtId="167" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

// Uma célula pode ser um valor simples ou um objeto:
//   { v: valor, f: "fórmula do Excel", tipo: "moeda", negrito: true, secao: true }
// Quando há fórmula, "v" é o resultado já calculado (aparece mesmo em programas que não recalculam).
let SEM_CACHE = false; // só para testes: omite o valor calculado das fórmulas

function escaparFormula(f) {
  return String(f).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function celulaXml(ref, valor, tipoColuna) {
  let negrito = false;
  let secao = false;
  let formula = null;
  let tipo = tipoColuna;
  if (valor && typeof valor === "object") {
    negrito = !!valor.negrito;
    secao = !!valor.secao;
    formula = valor.f || null;
    if (valor.tipo) tipo = valor.tipo;
    valor = valor.v;
  }

  if (formula) {
    const fx = `<f>${escaparFormula(formula)}</f>`;
    const n = Number(valor);
    const estilo = tipo === "moeda" ? (negrito ? ESTILO.negritoMoeda : ESTILO.moeda)
      : tipo === "percentual" ? ESTILO.percentual
      : tipo === "inteiro" ? ESTILO.inteiro
      : tipo === "numero" ? ESTILO.numero
      : negrito ? ESTILO.negrito : ESTILO.padrao;
    if (SEM_CACHE) return `<c r="${ref}" s="${estilo}">${fx}</c>`;
    if (Number.isFinite(n) && valor !== "" && valor !== null) return `<c r="${ref}" s="${estilo}">${fx}<v>${n}</v></c>`;
    return `<c r="${ref}" s="${estilo}" t="str">${fx}<v>${escapar(valor ?? "")}</v></c>`;
  }

  if (secao) {
    return `<c r="${ref}" s="${ESTILO.secao}" t="inlineStr"><is><t xml:space="preserve">${escapar(valor ?? "")}</t></is></c>`;
  }
  if (valor === null || valor === undefined || valor === "") return "";

  if (tipo === "moeda" || tipo === "numero" || tipo === "percentual" || tipo === "inteiro") {
    const n = Number(valor);
    if (Number.isFinite(n)) {
      const estilo = tipo === "moeda" ? (negrito ? ESTILO.negritoMoeda : ESTILO.moeda)
        : tipo === "percentual" ? ESTILO.percentual
        : tipo === "inteiro" ? ESTILO.inteiro
        : ESTILO.numero;
      return `<c r="${ref}" s="${estilo}"><v>${n}</v></c>`;
    }
  }
  if (tipo === "data" || tipo === "datahora") {
    const serial = serialExcel(valor);
    if (serial !== null) {
      return `<c r="${ref}" s="${tipo === "data" ? ESTILO.data : ESTILO.datahora}"><v>${serial}</v></c>`;
    }
  }
  const estilo = negrito ? ESTILO.negrito : ESTILO.padrao;
  return `<c r="${ref}" s="${estilo}" t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`;
}

function planilhaXml({ colunas, linhas }) {
  const ultimaCol = letraColuna(Math.max(colunas.length - 1, 0));
  const total = linhas.length + 1;

  const cols = colunas
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.largura || 16}" customWidth="1"/>`)
    .join("");

  const cabecalho = colunas
    .map((c, i) => `<c r="${letraColuna(i)}1" s="${ESTILO.cabecalho}" t="inlineStr"><is><t>${escapar(c.titulo)}</t></is></c>`)
    .join("");

  const corpo = linhas
    .map((linha, r) => {
      const celulas = colunas.map((c, i) => celulaXml(`${letraColuna(i)}${r + 2}`, linha[i], c.tipo)).join("");
      return `<row r="${r + 2}">${celulas}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<dimension ref="A1:${ultimaCol}${total}"/>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${cols}</cols>
<sheetData><row r="1" ht="24" customHeight="1">${cabecalho}</row>${corpo}</sheetData>
${linhas.length > 0 ? `<autoFilter ref="A1:${ultimaCol}${total}"/>` : ""}
</worksheet>`;
}

function nomeAba(nome, usados) {
  let base = String(nome).replace(/[\\/?*[\]:]/g, " ").trim().slice(0, 31) || "Planilha";
  let final = base;
  let n = 2;
  while (usados.has(final.toLowerCase())) final = `${base.slice(0, 28)} ${n++}`;
  usados.add(final.toLowerCase());
  return final;
}

export function gerarXlsx(abas, opcoes = {}) {
  SEM_CACHE = !!opcoes.semCache;
  const usados = new Set();
  const nomes = abas.map((a) => nomeAba(a.nome, usados));

  const arquivos = [
    {
      caminho: "[Content_Types].xml",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("\n")}
</Types>`
    },
    {
      caminho: "_rels/.rels",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
    },
    {
      caminho: "xl/workbook.xml",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets>
${nomes.map((n, i) => `<sheet name="${escapar(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("\n")}
</sheets>
<calcPr calcId="191029" fullCalcOnLoad="1"/>
</workbook>`
    },
    {
      caminho: "xl/_rels/workbook.xml.rels",
      conteudo: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("\n")}
<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
    },
    { caminho: "xl/styles.xml", conteudo: STYLES_XML },
    ...abas.map((a, i) => ({ caminho: `xl/worksheets/sheet${i + 1}.xml`, conteudo: planilhaXml(a) }))
  ];

  return montarZip(arquivos);
}
