import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { obterCatalogo } from "../services/catalogo";
import { empresa } from "../empresa";
import Marca from "../components/Marca";
import Icone from "../components/Icone";
import { moeda, simboloUnidade, quantidadeComUnidade, precoPorUnidade, unidadeInteira, tipoInfo, linkWhatsApp } from "../utils/formatar";

// Catálogo público (sem login) + pedido pelo WhatsApp
export default function Catalogo() {
  const { usuarioId } = useParams();
  const [loja, setLoja] = useState(null);
  const [produtos, setProdutos] = useState([]);
  const [carrinho, setCarrinho] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    obterCatalogo(usuarioId)
      .then((d) => { setLoja(d.loja); setProdutos(d.produtos); })
      .catch((err) => setErro(err.message))
      .finally(() => setCarregando(false));
  }, [usuarioId]);

  function alterar(produto, sinal) {
    const passo = unidadeInteira(produto.unidade) ? 1 : 0.5;
    setCarrinho((atual) => {
      const nova = Math.max(0, Math.round(((atual[produto.id] || 0) + sinal * passo) * 100) / 100);
      const copia = { ...atual };
      if (nova === 0) delete copia[produto.id]; else copia[produto.id] = nova;
      return copia;
    });
  }

  const destino = (loja && loja.telefone) || empresa.whatsapp;
  const materiais = produtos.filter((p) => p.tipo === "material");
  const servicos = produtos.filter((p) => p.tipo === "servico");
  const locacoes = produtos.filter((p) => p.tipo === "locacao");
  const selecionados = Object.entries(carrinho).map(([id, quantidade]) => ({ produto: produtos.find((p) => p.id === Number(id)), quantidade })).filter((i) => i.produto);
  const total = selecionados.reduce((t, i) => t + Number(i.produto.preco) * i.quantidade, 0);
  const linkContato = linkWhatsApp(destino, `Olá, ${empresa.nome}! Gostaria de pedir um orçamento.`);

  function finalizar() {
    if (!selecionados.length) return;
    const linhas = selecionados.map((i) => `- ${quantidadeComUnidade(i.quantidade, i.produto.unidade)} de ${i.produto.nome} (${precoPorUnidade(i.produto.preco, i.produto.unidade)})`);
    const msg = `Olá, ${empresa.nome}! Gostaria de fazer o seguinte pedido:\n\n${linhas.join("\n")}\n\nTotal estimado: ${moeda(total)}\n\nPode me passar o prazo de entrega e a forma de pagamento?`;
    window.open(linkWhatsApp(destino, msg), "_blank");
  }

  function pedirOrcamento(p) {
    const msg = `Olá, ${empresa.nome}! Gostaria de um orçamento de: ${p.nome}.`;
    window.open(linkWhatsApp(destino, msg), "_blank");
  }

  if (carregando) return <p style={{ padding: 32, fontSize: "1.2rem" }}>Carregando catálogo…</p>;
  if (erro) return <div style={{ padding: 32 }}><div className="mensagem mensagem-erro" role="alert">{erro}</div></div>;

  function CartaoServico({ p }) {
    const consulta = Number(p.preco) === 0;
    return (
      <div className="servico">
        <h3><Icone nome={tipoInfo(p.tipo).icone} tamanho={28} /> {p.nome}</h3>
        {p.descricao && <p>{p.descricao}</p>}
        <span className="produto-preco">{consulta ? "Sob consulta" : <>{moeda(p.preco)} <small>/ {simboloUnidade(p.unidade)}</small></>}</span>
        <button type="button" className="btn btn-whatsapp" onClick={() => pedirOrcamento(p)}><Icone nome="whatsapp" tamanho={22} /> Pedir orçamento</button>
      </div>
    );
  }

  return (
    <>
      <div className="faixa" aria-hidden="true" />
      <header className="cat-topo">
        <div className="cat-topo-interno">
          <Marca claro />
          <a className="btn btn-pequeno btn-whatsapp" href={linkContato} target="_blank" rel="noreferrer"><Icone nome="whatsapp" tamanho={20} /> {empresa.telefone}</a>
        </div>
      </header>

      <section className="cat-hero">
        <div className="cat-hero-interno">
          <h1>{empresa.nomeCompleto.replace("Terraplanagem", "")}<em>Terraplanagem</em></h1>
          <p>{empresa.slogan}. Atendemos Planaltina e todo o Distrito Federal.</p>
          <a className="btn btn-primario" href={linkContato} target="_blank" rel="noreferrer"><Icone nome="whatsapp" tamanho={22} /> Pedir orçamento pelo WhatsApp</a>
        </div>
      </section>

      <main className="cat-principal">
        {materiais.length > 0 && (
          <section className="cat-secao">
            <h2><Icone nome="caminhao" tamanho={32} /> Materiais</h2>
            <p className="subtitulo">Escolha as quantidades e envie o pedido pelo WhatsApp.</p>
            <div className="catalogo-grid">
              {materiais.map((p) => (
                <div key={p.id} className="produto-card">
                  {p.foto_url ? <img className="produto-foto" src={p.foto_url} alt={p.nome} loading="lazy" /> : <div className="produto-foto produto-sem-foto"><Icone nome="caminhao" tamanho={48} /></div>}
                  <div className="produto-corpo">
                    <span className="produto-nome">{p.nome}</span>
                    {p.descricao && <p className="produto-desc">{p.descricao}</p>}
                    <span className="produto-preco">{Number(p.preco) === 0 ? "Sob consulta" : <>{moeda(p.preco)} <small>/ {simboloUnidade(p.unidade)}</small></>}</span>
                    <div className="qtd">
                      <span className="dica">Quantidade ({simboloUnidade(p.unidade)})</span>
                      <div className="qtd-controle">
                        <button type="button" onClick={() => alterar(p, -1)} aria-label={`Diminuir ${p.nome}`}>−</button>
                        <span>{(carrinho[p.id] || 0).toString().replace(".", ",")}</span>
                        <button type="button" onClick={() => alterar(p, 1)} aria-label={`Aumentar ${p.nome}`}>+</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="cat-secao">
          <h2><Icone nome="terreno" tamanho={32} /> Serviços</h2>
          <div className="servicos-grid">
            {servicos.length > 0 ? servicos.map((p) => <CartaoServico key={p.id} p={p} />) : empresa.servicos.slice(0, 3).map((s) => (
              <div key={s.titulo} className="servico"><h3><Icone nome="terreno" tamanho={28} /> {s.titulo}</h3><p>{s.texto}</p>
                <button type="button" className="btn btn-whatsapp" onClick={() => window.open(linkWhatsApp(destino, `Olá, ${empresa.nome}! Gostaria de um orçamento de ${s.titulo}.`), "_blank")}><Icone nome="whatsapp" tamanho={22} /> Pedir orçamento</button></div>
            ))}
          </div>
        </section>

        <section className="cat-secao">
          <h2><Icone nome="maquina" tamanho={32} /> Locação de máquinas</h2>
          <div className="servicos-grid">
            {locacoes.length > 0 ? locacoes.map((p) => <CartaoServico key={p.id} p={p} />) : (
              <div className="servico"><h3><Icone nome="maquina" tamanho={28} /> Máquinas por hora ou diária</h3><p>Equipamentos pesados com operador. Consulte disponibilidade e valores.</p>
                <button type="button" className="btn btn-whatsapp" onClick={() => window.open(linkWhatsApp(destino, `Olá, ${empresa.nome}! Gostaria de um orçamento de locação de máquinas.`), "_blank")}><Icone nome="whatsapp" tamanho={22} /> Pedir orçamento</button></div>
            )}
          </div>
        </section>
      </main>

      <footer className="cat-rodape">
        <div className="cat-rodape-interno">
          <div><h3>{empresa.nomeCompleto}</h3><p>{empresa.endereco}</p><p>CEP {empresa.cep}</p><p><a href={empresa.mapa} target="_blank" rel="noreferrer">Ver no mapa</a></p></div>
          <div><h3>Contato</h3><p>WhatsApp: <a href={linkContato} target="_blank" rel="noreferrer">{empresa.telefone}</a></p><p>Instagram: <a href={empresa.instagram} target="_blank" rel="noreferrer">{empresa.instagramUsuario}</a></p></div>
        </div>
      </footer>

      {selecionados.length > 0 && (
        <div className="barra-carrinho">
          <div className="barra-carrinho-interno">
            <strong>Total estimado: {moeda(total)}</strong>
            <button type="button" className="btn btn-whatsapp" onClick={finalizar}><Icone nome="whatsapp" tamanho={22} /> Enviar pedido pelo WhatsApp</button>
          </div>
        </div>
      )}
    </>
  );
}
