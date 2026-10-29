import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarProdutos } from "../services/produtos";
import { quantidadeComUnidade } from "../utils/formatar";

// RF09 — Alerta de estoque baixo, exibido no painel
export default function AlertaEstoque() {
  const [baixos, setBaixos] = useState([]);

  useEffect(() => {
    listarProdutos()
      .then((produtos) => setBaixos(produtos.filter((p) => p.estoque_baixo)))
      .catch(() => {}); // é só um aviso: falha silenciosa é aceitável
  }, []);

  if (baixos.length === 0) return null;

  return (
    <div className="alerta-estoque">
      <strong>Estoque baixo em {baixos.length} material(is):</strong>
      <ul>
        {baixos.map((p) => (
          <li key={p.id}>
            {p.nome} — restam {quantidadeComUnidade(p.quantidade_estoque, p.unidade)} (mínimo: {p.estoque_minimo})
          </li>
        ))}
      </ul>
      <p style={{ margin: "8px 0 0" }}>
        <Link to="/produtos">Ir para Materiais e repor o estoque</Link>
      </p>
    </div>
  );
}
