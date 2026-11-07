// Gráfico de barras empilhadas em SVG (sem biblioteca). Cada cor é um material.
// periodos: [{ chave, rotulo }]   series: [{ id, nome, cor }]   valores: { [chave]: { [serieId]: número } }
function escalaBonita(maximo) {
  if (maximo <= 0) return { topo: 1, passo: 0.25 };
  const bruto = maximo / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto)));
  const frac = bruto / ordem;
  const passoBase = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  const passo = passoBase * ordem;
  return { topo: passo * Math.ceil(maximo / passo), passo };
}

export default function GraficoBarras({ periodos, series, valores, formato, descricao }) {
  const larguraBarra = 34;
  const espaco = periodos.length > 14 ? 52 : 66;
  const margemEsq = 76;
  const largura = Math.max(560, margemEsq + periodos.length * espaco + 16);
  const alturaTopo = 24;
  const alturaGrafico = 230;
  const alturaTotal = alturaTopo + alturaGrafico + 44;

  const totais = periodos.map((p) => series.reduce((soma, s) => soma + (valores[p.chave]?.[s.id] || 0), 0));
  const { topo, passo } = escalaBonita(Math.max(0, ...totais));
  const y = (v) => alturaTopo + alturaGrafico - (v / topo) * alturaGrafico;
  const linhas = [];
  for (let v = 0; v <= topo + passo / 2; v += passo) linhas.push(v);

  return (
    <div className="grafico-rolagem">
      <svg className="grafico" width={largura} style={{ width: "100%", minWidth: Math.min(largura, 900), maxWidth: margemEsq + periodos.length * 120 + 40, display: "block", margin: "0 auto" }} height={alturaTotal} viewBox={`0 0 ${largura} ${alturaTotal}`} role="img" aria-label={descricao}>
        {linhas.map((v) => (
          <g key={v}>
            <line x1={margemEsq} x2={largura - 8} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#262626" : "#d9d2c3"} strokeWidth={v === 0 ? 2 : 1} />
            <text x={margemEsq - 10} y={y(v) + 5} textAnchor="end" className="grafico-eixo">{formato(v, true)}</text>
          </g>
        ))}
        {periodos.map((p, i) => {
          const x = margemEsq + i * espaco + (espaco - larguraBarra) / 2;
          let acumulado = 0;
          return (
            <g key={p.chave}>
              {series.map((s) => {
                const v = valores[p.chave]?.[s.id] || 0;
                if (v <= 0) return null;
                const yTopo = y(acumulado + v);
                const h = y(acumulado) - yTopo;
                acumulado += v;
                return (
                  <rect key={s.id} x={x} y={yTopo} width={larguraBarra} height={h} fill={s.cor} stroke="#fffdf8" strokeWidth="1">
                    <title>{`${p.rotulo} — ${s.nome}: ${formato(v)}`}</title>
                  </rect>
                );
              })}
              {totais[i] > 0 && (
                <text x={x + larguraBarra / 2} y={y(totais[i]) - 6} textAnchor="middle" className="grafico-valor">{formato(totais[i], true)}</text>
              )}
              <text x={x + larguraBarra / 2} y={alturaTopo + alturaGrafico + 22} textAnchor="middle" className="grafico-eixo">{p.rotulo}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
