// Barras lado a lado: o que ENTROU (verde) e o que SAIU (vermelho) em cada período.
// linhas: [{ periodo, rotulo, entradas, saidas }]
function escala(max) {
  if (max <= 0) return { topo: 1, passo: 0.25 };
  const bruto = max / 4;
  const ordem = Math.pow(10, Math.floor(Math.log10(bruto)));
  const f = bruto / ordem;
  const passo = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * ordem;
  return { topo: passo * Math.ceil(max / passo), passo };
}

export default function GraficoBalanco({ linhas, formato, descricao }) {
  const larguraBarra = 22;
  const espaco = linhas.length > 14 ? 62 : 84;
  const margemEsq = 76;
  const largura = Math.max(560, margemEsq + linhas.length * espaco + 16);
  const topoY = 24, alturaG = 220, total = topoY + alturaG + 44;
  const { topo, passo } = escala(Math.max(0, ...linhas.flatMap((l) => [l.entradas, l.saidas])));
  const y = (v) => topoY + alturaG - (v / topo) * alturaG;
  const guias = [];
  for (let v = 0; v <= topo + passo / 2; v += passo) guias.push(v);

  return (
    <div className="grafico-rolagem">
      <svg className="grafico" width={largura} style={{ width: "100%", minWidth: Math.min(largura, 900), maxWidth: margemEsq + linhas.length * 120 + 40, display: "block", margin: "0 auto" }} height={total} viewBox={`0 0 ${largura} ${total}`} role="img" aria-label={descricao}>
        {guias.map((v) => (
          <g key={v}>
            <line x1={margemEsq} x2={largura - 8} y1={y(v)} y2={y(v)} stroke={v === 0 ? "#262626" : "#d9d2c3"} strokeWidth={v === 0 ? 2 : 1} />
            <text x={margemEsq - 10} y={y(v) + 5} textAnchor="end" className="grafico-eixo">{formato(v, true)}</text>
          </g>
        ))}
        {linhas.map((l, i) => {
          const x0 = margemEsq + i * espaco + (espaco - larguraBarra * 2 - 4) / 2;
          return (
            <g key={l.periodo}>
              <rect x={x0} y={y(l.entradas)} width={larguraBarra} height={y(0) - y(l.entradas)} fill="#2a6b37"><title>{`${l.rotulo} — entrou ${formato(l.entradas)}`}</title></rect>
              <rect x={x0 + larguraBarra + 4} y={y(l.saidas)} width={larguraBarra} height={y(0) - y(l.saidas)} fill="#a8331f"><title>{`${l.rotulo} — saiu ${formato(l.saidas)}`}</title></rect>
              <text x={x0 + larguraBarra + 2} y={topoY + alturaG + 22} textAnchor="middle" className="grafico-eixo">{l.rotulo}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
