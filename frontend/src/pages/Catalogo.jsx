import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { obterCatalogo } from "../services/catalogo";
import { empresa } from "../empresa";
import Marca from "../components/Marca";
import { moeda, simboloUnidade, quantidadeComUnidade, linkWhatsApp } from "../utils/formatar";

// RF06 — Catálogo digital público (sem login) + RF07 — pedido via WhatsApp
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

  // O pedido vai para o WhatsApp cadastrado pelo comerciante; se não houver, o da empresa
  const destino = (loja && loja.telefone) || empresa.whatsapp;

  // RF07 — monta a mensagem do pedido e abre o WhatsApp
  function finalizarPedido() {
    if (itensSelecionados.length === 0) return;

    const linhas = itensSelecionados.map(
      (item) =>
        `- ${quantidadeComUnidade(item.quantidade, item.produto.unidade)} de ${item.produto.nome} (${moeda(item.produto.preco)} / ${simboloUnidade(item.produto.unidade)})`
    );
    const mensagem =
      `Olá, ${empresa.nome}! Gostaria de fazer o seguinte pedido:\n\n` +
      linhas.join("\n") +
      `\n\nTotal estimado: ${moeda(totalCarrinho)}\n\nPode me passar o prazo de entrega e a forma de pagamento?`;

    window.open(linkWhatsApp(destino, mensagem), "_blank");
  }

  if (carregando) return <p style={{ padding: "32px" }}>Carregando catálogo...</p>;
  if (erro) return <div className="container"><div className="msg-erro">{erro}</div></div>;

  const linkContato = linkWhatsApp(destino, `Olá, ${empresa.nome}! Gostaria de pedir um orçamento.`);

  return (
    <>
      <div className="faixa" aria-hidden="true" />
      <header className="cat-topo">
        <div className="cat-topo-interno">
          <Marca claro />
          <a className="btn btn-pequeno" href={linkContato} target="_blank" rel="noreferrer">
            WhatsApp {empresa.telefone}
          </a>
        </div>
      </header>

      <section className="cat-hero">
        <div className="cat-hero-interno">
          <h1>
            {empresa.nomeCompleto.replace("Terraplanagem", "")}
            <em>Terraplanagem</em>
          </h1>
          <p>{empresa.slogan}. Atendemos Planaltina e todo o Distrito Federal.</p>
          <a className="btn btn-primario" href={linkContato} target="_blank" rel="noreferrer">
            Pedir orçamento pelo WhatsApp
          </a>
        </div>
      </section>

      <main className="container">
        <section className="cat-secao">
          <h2>O que fazemos</h2>
          <div className="servicos-grid">
            {empresa.servicos.map((s) => (
              <div key={s.titulo} className="servico">
                <h3>{s.titulo}</h3>
                <p>{s.texto}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="cat-secao">
          <h2>Materiais disponíveis</h2>
          <p className="subtitulo">Escolha as quantidades e envie o pedido pelo WhatsApp.</p>
          {produtos.length === 0 ? (
            <p className="vazio">Nenhum material disponível no momento. Fale com a gente pelo WhatsApp.</p>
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
                    <span className="produto-preco">
                      {moeda(p.preco)} <small>/ {simboloUnidade(p.unidade)}</small>
                    </span>
                    <div className="qtd">
                      <span className="dica">Quantidade ({simboloUnidade(p.unidade)})</span>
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
        </section>
      </main>

      <footer className="cat-rodape">
        <div className="cat-rodape-interno">
          <div>
            <h3>{empresa.nomeCompleto}</h3>
            <p>{empresa.endereco}</p>
            <p>CEP {empresa.cep}</p>
            <p><a href={empresa.mapa} target="_blank" rel="noreferrer">Ver no mapa</a></p>
          </div>
          <div>
            <h3>Contato</h3>
            <p>WhatsApp: <a href={linkContato} target="_blank" rel="noreferrer">{empresa.telefone}</a></p>
            <p>Instagram: <a href={empresa.instagram} target="_blank" rel="noreferrer">{empresa.instagramUsuario}</a></p>
          </div>
        </div>
      </footer>

      {itensSelecionados.length > 0 && (
        <div className="barra-carrinho">
          <div className="barra-carrinho-interno">
            <strong>Total estimado: {moeda(totalCarrinho)}</strong>
            <button className="btn btn-whatsapp" onClick={finalizarPedido}>
              Enviar pedido pelo WhatsApp
            </button>
          </div>
        </div>
      )}
    </>
  );
}
