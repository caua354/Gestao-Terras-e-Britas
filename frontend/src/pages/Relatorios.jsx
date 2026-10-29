import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import GraficoBarras from "../components/GraficoBarras";
import Icone from "../components/Icone";
import { obterRelatorioVendas } from "../services/relatorios";
import { moeda, numero, hojeISO, somarDias, quantidadeComUnidade } from "../utils/formatar";
import { gerarPeriodos, listarMateriais, montarValores, rotuloLongo } from "../utils/relatorio";

// Atalhos de período: quantos dias/semanas/meses mostrar
const PRESETS = {
  dia: [{ r: "Últimos 7 dias", n: 7 }, { r: "Últimos 14 dias", n: 14 }, { r: "Últimos 30 dias", n: 30 }],
  semana: [{ r: "Últimas 4 semanas", n: 4 }, { r: "Últimas 8 semanas", n: 8 }, { r: "Últimas 12 semanas", n: 12 }],
  mes: [{ r: "Últimos 3 meses", n: 3 }, { r: "Últimos 6 meses", n: 6 }, { r: "Últimos 12 meses", n: 12 }]
};

function inicioDoPeriodo(periodo, n) {
  const hoje = hojeISO();
  if (periodo === "dia") return somarDias(hoje, -(n - 1));
  if (periodo === "semana") return somarDias(hoje, -(n * 7 - 1));
  let [a, m] = hoje.split("-").map(Number);
  m -= n - 1;
  while (m < 1) { m += 12; a -= 1; }
  return `${a}-${String(m).padStart(2, "0")}-01`;
}

export default function Relatorios() {
  const [periodo, setPeriodo] = useState("dia");
  const [indicePreset, setIndicePreset] = useState(0);
  const [materialId, setMaterialId] = useState("");
  const [metrica, setMetrica] = useState("valor");
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const preset = PRESETS[periodo][indicePreset];
  const de = inicioDoPeriodo(periodo, preset.n);
  const ate = hojeISO();

  useEffect(() => {
    setCarregando(true);
    setErro("");
    obterRelatorioVendas({ periodo, de, ate })
      .then(setDados)
      .catch((err) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [periodo, de, ate]);

  const linhas = dados?.linhas || [];
  const materiais = useMemo(() => listarMateriais(linhas), [linhas]);
  const escolhido = materiais.find((m) => String(m.id) === String(materialId)) || null;
  const metricaEfetiva = escolhido ? metrica : "valor";
  const filtradas = escolhido ? linhas.filter((l) => l.produto_id === escolhido.id) : linhas;
  const periodos = gerarPeriodos(periodo, de, ate);
  const valores = montarValores(linhas, metricaEfetiva, escolhido ? escolhido.id : null);
  const series = escolhido ? [escolhido] : materiais;

  const formato = (v, compacto) => metricaEfetiva === "quantidade"
    ? `${numero(v)} ${escolhido.unidade === "hora" ? "h" : ""}`.trim()
    : (compacto && v >= 1000 ? `R$ ${numero(v / 1000)} mil` : moeda(v));

  const totalValor = filtradas.reduce((t, l) => t + l.valor, 0);
  const porPeriodo = {};
  filtradas.forEach((l) => { porPeriodo[l.periodo] = (porPeriodo[l.periodo] || 0) + l.valor; });
  const melhor = Object.entries(porPeriodo).sort((a, b) => b[1] - a[1])[0];

  const ranking = materiais
    .map((m) => {
      const ls = linhas.filter((l) => l.produto_id === m.id);
      return { ...m, quantidade: ls.reduce((t, l) => t + l.quantidade, 0), valor: ls.reduce((t, l) => t + l.valor, 0) };
    })
    .sort((a, b) => b.valor - a.valor);
  const totalGeral = ranking.reduce((t, r) => t + r.valor, 0);

  const nomePeriodo = { dia: "dia", semana: "semana", mes: "mês" }[periodo];
  const descricaoGrafico = `Vendas por ${nomePeriodo}${escolhido ? ` de ${escolhido.nome}` : ", separadas por material"}`;

  return (
    <Layout>
      <CabecalhoPagina icone="relatorios" titulo="Relatórios de vendas" subtitulo="Quanto foi vendido de cada material, serviço ou máquina, por dia, semana ou mês." />

      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      <div className="card">
        <div className="relatorio-controles">
          <div>
            <span className="campo-rotulo">Ver por</span>
            <div className="segmentos" role="group" aria-label="Agrupar vendas por">
              {[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([v, r]) => (
                <button key={v} type="button" aria-pressed={periodo === v} onClick={() => { setPeriodo(v); setIndicePreset(0); }}>{r}</button>
              ))}
            </div>
          </div>
          <Campo rotulo="Período">
            <select className="input" value={indicePreset} onChange={(e) => setIndicePreset(Number(e.target.value))}>
              {PRESETS[periodo].map((p, i) => <option key={p.r} value={i}>{p.r}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Material ou serviço">
            <select className="input" value={materialId} onChange={(e) => setMaterialId(e.target.value)}>
              <option value="">Todos juntos</option>
              {materiais.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
            </select>
          </Campo>
          {escolhido && (
            <div>
              <span className="campo-rotulo">Mostrar</span>
              <div className="segmentos" role="group" aria-label="O que mostrar no gráfico">
                <button type="button" aria-pressed={metrica === "valor"} onClick={() => setMetrica("valor")}>Em reais</button>
                <button type="button" aria-pressed={metrica === "quantidade"} onClick={() => setMetrica("quantidade")}>Em quantidade</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {carregando ? <Carregando texto="Montando o relatório…" /> : linhas.length === 0 ? (
        <div className="card"><EstadoVazio icone="relatorios" titulo="Sem vendas neste período" texto="Escolha um período maior ou registre vendas em “Vendas”." /></div>
      ) : (
        <>
          <div className="indicadores">
            <div className="indicador destaque"><span className="indicador-icone"><Icone nome="dinheiro" tamanho={26} /></span><div><strong>{moeda(totalValor)}</strong><span className="rotulo">Total vendido{escolhido ? ` de ${escolhido.nome}` : ""}</span></div></div>
            {ranking[0] && !escolhido && <div className="indicador"><span className="indicador-icone"><Icone nome="caminhao" tamanho={26} /></span><div><strong>{ranking[0].nome}</strong><span className="rotulo">Mais vendido</span></div></div>}
            {melhor && <div className="indicador"><span className="indicador-icone"><Icone nome="calendario" tamanho={26} /></span><div><strong>{moeda(melhor[1])}</strong><span className="rotulo">Melhor {nomePeriodo}: {rotuloLongo(periodo, melhor[0])}</span></div></div>}
          </div>

          <div className="card">
            <h2>{escolhido ? `${escolhido.nome} — ${metricaEfetiva === "valor" ? "em reais" : `em ${escolhido.unidade === "hora" ? "horas" : "quantidade"}`}` : "Vendas por material (em reais)"}</h2>
            <GraficoBarras periodos={periodos} series={series} valores={valores} formato={formato} descricao={descricaoGrafico} />
            <div className="legenda">
              {series.map((m) => <span key={m.id} className="legenda-item"><span className="legenda-cor" style={{ background: m.cor }} />{m.nome}</span>)}
            </div>
          </div>

          <div className="card">
            <h2>Ranking no período</h2>
            <div className="tabela-wrap">
              <table className="tabela">
                <thead><tr><th>Item</th><th className="num">Quantidade vendida</th><th className="num">Valor</th><th>Participação</th></tr></thead>
                <tbody>
                  {ranking.map((r) => {
                    const pct = totalGeral ? (r.valor / totalGeral) * 100 : 0;
                    return (
                      <tr key={r.id}>
                        <td><span className="legenda-item"><span className="legenda-cor" style={{ background: r.cor }} />{r.nome}</span></td>
                        <td className="num">{quantidadeComUnidade(r.quantidade, r.unidade)}</td>
                        <td className="num">{moeda(r.valor)}</td>
                        <td><div className="proporcao"><div className="proporcao-trilho"><div className="proporcao-barra" style={{ width: `${pct}%`, background: r.cor }} /></div><span>{numero(pct)}%</span></div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card">
            <h2>Detalhe por {nomePeriodo}</h2>
            <div className="tabela-wrap">
              <table className="tabela">
                <thead><tr><th>{periodo === "dia" ? "Dia" : periodo === "semana" ? "Semana" : "Mês"}</th><th>Item</th><th className="num">Quantidade</th><th className="num">Valor</th></tr></thead>
                <tbody>
                  {[...filtradas].sort((a, b) => (a.periodo < b.periodo ? 1 : a.periodo > b.periodo ? -1 : a.produto_nome.localeCompare(b.produto_nome))).map((l, i) => (
                    <tr key={i}><td>{rotuloLongo(periodo, l.periodo)}</td><td>{l.produto_nome}</td><td className="num">{quantidadeComUnidade(l.quantidade, l.unidade)}</td><td className="num">{moeda(l.valor)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
