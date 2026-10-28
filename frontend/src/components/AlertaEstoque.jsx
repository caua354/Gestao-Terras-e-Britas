import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarProdutos } from "../services/produtos";

// RF09 — Alerta de estoque baixo, exibido no painel
export default function AlertaEstoque() {
  const [produtosBaixos, setProdutosBaixos] = useState([]);

  useEffect(() => {
    listarProdutos()
      .then((produtos) => setProdutosBaixos(produtos.filter((p) => p.estoque_baixo)))
      .catch(() => {}); // é só um aviso: falha silenciosa é aceitável
  }, []);

  if (produtosBaixos.length === 0) return null;

  return (
    <div className="alerta-estoque">
      <strong>⚠ Estoque baixo em {produtosBaixos.length} produto(s):</strong>
      <ul>
        {produtosBaixos.map((p) => (
          <li key={p.id}>
            {p.nome} — restam {p.quantidade_estoque} (mínimo: {p.estoque_minimo})
          </li>
        ))}
      </ul>
      <p style={{ margin: "8px 0 0" }}>
        <Link to="/produtos">Ir para Produtos e repor o estoque</Link>
      </p>
    </div>
  );
}
