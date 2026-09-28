import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { obterCatalogo } from "../services/catalogo";

// RF06 — Task: Criar página pública de catálogo (vitrine)
// RF07 — Task: Implementar seleção de produtos + geração do link wa.me
export default function Catalogo() {
  const { usuarioId } = useParams();
  const [loja, setLoja] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [carrinho, setCarrinho] = useState({}); // { produtoId: quantidade }
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    obterCatalogo(usuarioId)
      .then((dados) => {
        setLoja(dados.loja);
        setProdutos(dados.produtos);
      })
      .catch((err) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [usuarioId]);

  function alterarQuantidade(produtoId, delta) {
    setCarrinho((atual) => {
      const atualQtd = atual[produtoId] || 0;
      const novaQtd = Math.max(0, atualQtd + delta);
      const copia = { ...atual };
      if (novaQtd === 0) {
        delete copia[produtoId];
      } else {
        copia[produtoId] = novaQtd;
      }
      return copia;
    });
  }

  function itensSelecionados() {
    return Object.entries(carrinho).map(([produtoId, quantidade]) => {
      const produto = produtos.find((p) => p.id === Number(produtoId));
      return { produto, quantidade };
    });
  }

  function totalCarrinho() {
    return itensSelecionados().reduce((total, item) => total + Number(item.produto.preco) * item.quantidade, 0);
  }

  // RF07 — Task: Implementar geração do link wa.me com os itens escolhidos
  function iniciarCompraWhatsApp() {
    const itens = itensSelecionados();
    if (itens.length === 0) return;

    const linhas = itens.map((item) => `- ${item.quantidade}x ${item.produto.nome} (R$ ${Number(item.produto.preco).toFixed(2)} cada)`);
    const mensagem =
      `Olá! Gostaria de fazer o seguinte pedido:\n\n` +
      linhas.join("\n") +
      `\n\nTotal: R$ ${totalCarrinho().toFixed(2)}`;

    const telefone = (loja?.telefone || "").replace(/\D/g, ""); // mantém só números
    const url = `https://wa.me/55${telefone}?text=${encodeURIComponent(mensagem)}`;
    window.open(url, "_blank");
  }

  if (carregando) return <p style={{ padding: "32px" }}>Carregando catálogo...</p>;
  if (erro) return <p style={{ padding: "32px", color: "#C0392B" }}>{erro}</p>;

  return (
    <div style={{ padding: "24px", maxWidth: "600px", margin: "0 auto" }}>
      <h1 style={{ marginBottom: "4px" }}>{loja.nome}</h1>
      <p style={{ color: "#666", marginBottom: "24px" }}>Catálogo digital — escolha os produtos e finalize pelo WhatsApp.</p>

      {produtos.length === 0 ? (
        <p>Nenhum produto disponível no momento.</p>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {produtos.map((p) => (
            <div
              key={p.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "12px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px"
              }}
            >
              <div>
                <strong>{p.nome}</strong>
                <p style={{ margin: "2px 0", color: "#555" }}>R$ {Number(p.preco).toFixed(2)}</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button onClick={() => alterarQuantidade(p.id, -1)}>-</button>
                <span>{carrinho[p.id] || 0}</span>
                <button onClick={() => alterarQuantidade(p.id, 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {itensSelecionados().length > 0 && (
        <div
          style={{
            position: "sticky",
            bottom: 0,
            backgroundColor: "#fff",
            borderTop: "1px solid #ddd",
            padding: "16px",
            marginTop: "24px"
          }}
        >
          <p><strong>Total: R$ {totalCarrinho().toFixed(2)}</strong></p>
          <button
            onClick={iniciarCompraWhatsApp}
            style={{
              width: "100%",
              padding: "12px",
              backgroundColor: "#25D366",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              fontSize: "16px",
              cursor: "pointer"
            }}
          >
            Finalizar pedido no WhatsApp
          </button>
        </div>
      )}
    </div>
  );
}
