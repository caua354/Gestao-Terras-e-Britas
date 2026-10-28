import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { obterCatalogo } from "../services/catalogo";
import { moeda, linkWhatsApp } from "../utils/formatar";

// RF06 — Catálogo digital público (sem login) + RF07 — compra via WhatsApp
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
      const novaQtd = Math.max(0, (atual[produtoId] || 0) + delta);
      const copia = { ...atual };
      if (novaQtd === 0) {
        delete copia[produtoId];
      } else {
        copia[produtoId] = novaQtd;
      }
      return copia;
    });
  }

  const itensSelecionados = Object.entries(carrinho)
    .map(([produtoId, quantidade]) => ({
      produto: produtos.find((p) => p.id === Number(produtoId)),
      quantidade
    }))
    .filter((item) => item.produto);

  const totalCarrinho = itensSelecionados.reduce(
    (total, item) => total + Number(item.produto.preco) * item.quantidade,
    0
  );

  // RF07 — monta a mensagem do pedido e abre o WhatsApp do comerciante
  function finalizarPedido() {
    if (itensSelecionados.length === 0) return;

    const linhas = itensSelecionados.map(
      (item) => `- ${item.quantidade}x ${item.produto.nome} (${moeda(item.produto.preco)} cada)`
    );
    const mensagem =
      `Olá! Gostaria de fazer o seguinte pedido:\n\n` +
      linhas.join("\n") +
      `\n\nTotal: ${moeda(totalCarrinho)}`;

    window.open(linkWhatsApp(loja.telefone, mensagem), "_blank");
  }

  if (carregando) return <p style={{ padding: "32px" }}>Carregando catálogo...</p>;
  if (erro) return <div className="container"><div className="msg-erro">{erro}</div></div>;

  return (
    <>
      <header className="catalogo-topo">
        <h1>{loja.nome}</h1>
        <p>Escolha os produtos e finalize o pedido pelo WhatsApp</p>
      </header>

      <main className="container">
        {produtos.length === 0 ? (
          <p className="vazio">Nenhum produto disponível no momento.</p>
        ) : (
          <div className="catalogo-grid">
            {produtos.map((p) => (
              <div key={p.id} className="produto-card">
                {p.foto_url ? (
                  <img className="produto-foto" src={p.foto_url} alt={p.nome} loading="lazy" />
                ) : (
                  <div className="produto-foto produto-sem-foto">Sem foto</div>
                )}
                <div className="produto-corpo">
                  <span className="produto-nome">{p.nome}</span>
                  {p.descricao && <p className="produto-desc">{p.descricao}</p>}
                  <span className="produto-preco">{moeda(p.preco)}</span>
                  <div className="qtd">
                    <span className="dica">Quantidade</span>
                    <div className="qtd-controle">
                      <button type="button" onClick={() => alterarQuantidade(p.id, -1)} aria-label={`Diminuir ${p.nome}`}>−</button>
                      <span>{carrinho[p.id] || 0}</span>
                      <button type="button" onClick={() => alterarQuantidade(p.id, 1)} aria-label={`Aumentar ${p.nome}`}>+</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {itensSelecionados.length > 0 && (
        <div className="barra-carrinho">
          <div className="barra-carrinho-interno">
            <strong>Total: {moeda(totalCarrinho)}</strong>
            {loja.telefone ? (
              <button className="btn btn-whatsapp" onClick={finalizarPedido}>
                Finalizar pedido no WhatsApp
              </button>
            ) : (
              <span className="dica">Este comerciante ainda não cadastrou um WhatsApp para receber pedidos.</span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
