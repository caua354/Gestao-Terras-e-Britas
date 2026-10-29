import { useEffect, useRef, useState } from "react";

// Número que "sobe" até o valor final (efeito animado). Respeita quem desativou animações no sistema.
export function useContagem(alvo, duracao = 900) {
  const [valor, setValor] = useState(0);
  const quadro = useRef(0);

  useEffect(() => {
    const reduzir = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduzir) {
      setValor(alvo);
      return undefined;
    }
    const inicio = performance.now();
    function passo(agora) {
      const t = Math.min(1, (agora - inicio) / duracao);
      const suave = 1 - Math.pow(1 - t, 3);
      setValor(alvo * suave);
      if (t < 1) quadro.current = requestAnimationFrame(passo);
    }
    quadro.current = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro.current);
  }, [alvo, duracao]);

  return valor;
}

const MONTE = "M8 140 C 38 132, 62 74, 100 34 C 138 74, 162 132, 192 140 Z";
const TOPO = 34;
const BASE = 140;

// Pilha de material (areia, brita, terra…) que "enche" conforme o estoque.
// nivel: 0 a 1 | minimo: 0 a 1 (marca tracejada do estoque mínimo)
export default function Pilha({ id, nivel, minimo = null, cor, rotulo }) {
  const [animado, setAnimado] = useState(false);

  useEffect(() => {
    const t = requestAnimationFrame(() => setAnimado(true));
    return () => cancelAnimationFrame(t);
  }, []);

  const n = Math.max(0, Math.min(1, nivel));
  const yMinimo = minimo === null ? null : BASE - (BASE - TOPO) * Math.max(0, Math.min(1, minimo));

  return (
    <svg className="pilha" viewBox="0 0 200 150" role="img" aria-label={rotulo}>
      <defs>
        <clipPath id={`monte-${id}`}>
          <path d={MONTE} />
        </clipPath>
      </defs>
      <path d={MONTE} fill="#ece6d6" />
      <g clipPath={`url(#monte-${id})`}>
        <rect
          className="pilha-nivel"
          x="0"
          y={TOPO}
          width="200"
          height={BASE - TOPO}
          fill={cor}
          style={{ transform: `scaleY(${animado ? n : 0})` }}
        />
        {yMinimo !== null && <line x1="0" x2="200" y1={yMinimo} y2={yMinimo} stroke="#262626" strokeWidth="2" strokeDasharray="6 5" />}
      </g>
      <path d={MONTE} fill="none" stroke="#262626" strokeWidth="3" strokeLinejoin="round" />
      <line x1="2" x2="198" y1={BASE + 4} y2={BASE + 4} stroke="#262626" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
