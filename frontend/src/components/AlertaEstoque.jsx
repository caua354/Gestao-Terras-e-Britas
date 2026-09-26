import { useEffect, useState } from "react";
import { listarProdutos } from "../services/produtos";

// RF09 — Task: Criar componente visual de alerta dedicado no painel
export default function AlertaEstoque() {
  const [produtosBaixos, setProdutosBaixos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    listarProdutos()
      .then((produtos) => setProdutosBaixos(produtos.filter((p) => p.estoque_baixo)))
      .catch(() => {}) // falha silenciosa aqui é aceitável — é só um alerta, não uma tela crítica
      .finally(() => setCarregando(false));
  }, []);

  if (carregando || produtosBaixos.length === 0) return null;

  return (
    <div
      style={{
        backgroundColor: "#FDEBD0",
        border: "1px solid #E67E22",
        borderRadius: "6px",
        padding: "12px 16px",
        marginBottom: "24px"
      }}
    >
      <strong>⚠ Estoque baixo em {produtosBaixos.length} produto(s):</strong>
      <ul style={{ margin: "8px 0 0", paddingLeft: "20px" }}>
        {produtosBaixos.map((p) => (
          <li key={p.id}>
            {p.nome} — restam {p.quantidade_estoque} (mínimo: {p.estoque_minimo})
          </li>
        ))}
      </ul>
    </div>
  );
}
