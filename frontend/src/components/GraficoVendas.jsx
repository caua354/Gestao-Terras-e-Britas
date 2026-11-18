import { useEffect, useMemo, useState } from "react";
import GraficoBarras from "./GraficoBarras";
import Carregando from "./Carregando";
import { obterRelatorioVendas } from "../services/relatorios";
import { moeda, hojeISO } from "../utils/formatar";
import { gerarPeriodos, listarMateriais, montarValores, PRESETS, inicioDoPeriodo } from "../utils/relatorio";

const formato = (v, compacto) => (compacto && v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : moeda(v));

// Gráfico de vendas do Painel: botões grandes para escolher Dia / Semana / Mês e quanto tempo mostrar.
export default function GraficoVendas({ periodo: periodoPai, aoMudarPeriodo }) {
  const [periodoInterno, setPeriodoInterno] = useState("mes");
  const periodo = periodoPai || periodoInterno;
  const setPeriodo = (v) => { setPeriodoInterno(v); if (aoMudarPeriodo) aoMudarPeriodo(v); };
  const [indice, setIndice] = useState(1);
  const [linhas, setLinhas] = useState(null);
  const [erro, setErro] = useState(false);

  const hoje = hojeISO();
  const preset = PRESETS[periodo][indice];
  const de = inicioDoPeriodo(periodo, preset.n, hoje);

  useEffect(() => {
    setLinhas(null);
    setErro(false);
    obterRelatorioVendas({ periodo, de, ate: hoje })
      .then((r) => setLinhas(r.linhas))
      .catch(() => setErro(true));
  }, [periodo, de, hoje]);

  const materiais = useMemo(() => listarMateriais(linhas || []), [linhas]);
  const total = (linhas || []).reduce((t, l) => t + l.valor, 0);
  const nome = { dia: "por dia", semana: "por semana", mes: "por mês" }[periodo];

  return (
    <section className="card grafico-destaque" aria-labelledby="titulo-grafico-vendas">
      <div className="grafico-topo">
        <div>
          <h2 id="titulo-grafico-vendas">Vendas {nome}</h2>
          {linhas && <p className="grafico-total">Total no período: <strong>{moeda(total)}</strong></p>}
        </div>
        <div className="grafico-botoes">
          <div className="segmentos" role="group" aria-label="Ver vendas por">
            {[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([v, r]) => (
              <button key={v} type="button" aria-pressed={periodo === v} onClick={() => { setPeriodo(v); setIndice(v === "mes" ? 1 : 0); }}>{r}</button>
            ))}
          </div>
          <div className="chips" role="group" aria-label="Quanto tempo mostrar">
            {PRESETS[periodo].map((p, i) => (
              <button key={p.r} type="button" className="chip" aria-pressed={indice === i} onClick={() => setIndice(i)}>{p.r}</button>
            ))}
          </div>
        </div>
      </div>

      {erro && <p className="vazio">Não foi possível carregar o gráfico agora.</p>}
      {!erro && linhas === null && <Carregando texto="Montando o gráfico…" />}
      {linhas && linhas.length === 0 && <p className="vazio">Ainda não há vendas neste período. Quando você registrar vendas, o gráfico aparece aqui.</p>}
      {linhas && linhas.length > 0 && (
        <>
          <GraficoBarras
            periodos={gerarPeriodos(periodo, de, hoje)}
            series={materiais}
            valores={montarValores(linhas, "valor", null)}
            formato={formato}
            descricao={`Vendas em reais ${nome}, separadas por material`}
          />
          <div className="legenda">
            {materiais.map((m) => <span key={m.id} className="legenda-item"><span className="legenda-cor" style={{ background: m.cor }} />{m.nome}</span>)}
          </div>
        </>
      )}
    </section>
  );
}
