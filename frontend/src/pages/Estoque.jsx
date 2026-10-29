import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Pilha, { useContagem } from "../components/Pilha";
import Icone from "../components/Icone";
import { Link } from "react-router-dom";
import { listarProdutos, atualizarProduto } from "../services/produtos";
import { corMaterial, numero, quantidadeComUnidade, simboloUnidade, unidadeInfo } from "../utils/formatar";

// Nível da pilha: estoque dividido pela capacidade do pátio (ou, se não houver, uma referência razoável)
function calcularNivel(p) {
  const estoque = Number(p.quantidade_estoque);
  const minimo = Number(p.estoque_minimo);
  const referencia = Number(p.capacidade) > 0 ? Number(p.capacidade) : Math.max(minimo * 4, estoque, 1);
  return { nivel: estoque / referencia, minimo: minimo > 0 ? minimo / referencia : null, referencia };
}

function situacaoDe(p) {
  const estoque = Number(p.quantidade_estoque);
  if (estoque <= 0) return "zerado";
  if (estoque <= Number(p.estoque_minimo)) return "baixo";
  return "ok";
}

const TEXTO_SITUACAO = {
  zerado: { icone: "alerta", rotulo: "Acabou. Precisa repor", classe: "badge-erro" },
  baixo: { icone: "alerta", rotulo: "Estoque baixo. Repor", classe: "badge-aviso" },
  ok: { icone: "check", rotulo: "Estoque em dia", classe: "badge-ok" }
};

function CartaoEstoque({ produto, onEntrada }) {
  const [abrirEntrada, setAbrirEntrada] = useState(false);
  const [quantidade, setQuantidade] = useState("");
  const [salvando, setSalvando] = useState(false);
  const unidade = unidadeInfo(produto.unidade);
  const situacao = situacaoDe(produto);
  const { nivel, minimo } = calcularNivel(produto);
  const numeroAnimado = useContagem(Number(produto.quantidade_estoque));
  const invalida = quantidade === "" || !(Number(quantidade) > 0) || (unidade.inteira && !Number.isInteger(Number(quantidade)));

  async function adicionar(e) {
    e.preventDefault();
    if (invalida) return;
    setSalvando(true);
    const ok = await onEntrada(produto, Number(quantidade));
    setSalvando(false);
    if (ok) {
      setQuantidade("");
      setAbrirEntrada(false);
    }
  }

  const t = TEXTO_SITUACAO[situacao];

  return (
    <article className="estoque-card" data-situacao={situacao}>
      <h3>{produto.nome}</h3>
      <Pilha id={produto.id} nivel={nivel} minimo={minimo} cor={corMaterial(produto.nome)} rotulo={`Pilha de ${produto.nome}: ${quantidadeComUnidade(produto.quantidade_estoque, produto.unidade)}`} />
      <div className="estoque-numero">
        {numero(numeroAnimado)}
        <small>{simboloUnidade(produto.unidade)}</small>
      </div>
      <div className="estoque-detalhe">
        Mínimo: {quantidadeComUnidade(produto.estoque_minimo, produto.unidade)}
        {Number(produto.capacidade) > 0 && <> · Cabe: {quantidadeComUnidade(produto.capacidade, produto.unidade)}</>}
      </div>
      <span className={`badge ${t.classe}`}><Icone nome={t.icone} tamanho={16} /> {t.rotulo}</span>

      {abrirEntrada ? (
        <form className="entrada-rapida" onSubmit={adicionar}>
          <input
            className="input"
            type="number"
            inputMode="decimal"
            min="0"
            step={unidade.inteira ? "1" : "0.01"}
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            placeholder={`Chegou quanto? (${simboloUnidade(produto.unidade)})`}
            aria-label={`Quantidade que chegou de ${produto.nome}`}
            autoFocus
          />
          <button type="submit" className="btn btn-primario btn-pequeno" disabled={invalida || salvando}>{salvando ? "…" : "Somar"}</button>
          <button type="button" className="btn btn-pequeno" onClick={() => setAbrirEntrada(false)} aria-label="Cancelar entrada"><Icone nome="fechar" tamanho={18} /></button>
        </form>
      ) : (
        <div className="acoes">
          <button type="button" className="btn btn-pequeno" onClick={() => setAbrirEntrada(true)}>
            <Icone nome="entrada" tamanho={18} /> Registrar entrada
          </button>
        </div>
      )}
    </article>
  );
}

export default function Estoque() {
  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("todos");

  async function carregar() {
    try {
      setItens(await listarProdutos());
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
  }, []);

  // Soma a quantidade que chegou ao estoque atual
  async function registrarEntrada(produto, quantidade) {
    setErro("");
    setSucesso("");
    try {
      await atualizarProduto(produto.id, {
        tipo: produto.tipo,
        nome: produto.nome,
        unidade: produto.unidade,
        preco: Number(produto.preco),
        controla_estoque: true,
        quantidade_estoque: Math.round((Number(produto.quantidade_estoque) + quantidade) * 100) / 100,
        estoque_minimo: Number(produto.estoque_minimo),
        capacidade: produto.capacidade ? Number(produto.capacidade) : null,
        descricao: produto.descricao,
        foto_url: produto.foto_url
      });
      setSucesso(`Entrada registrada: +${quantidadeComUnidade(quantidade, produto.unidade)} de ${produto.nome}.`);
      await carregar();
      return true;
    } catch (err) {
      setErro(err.message);
      return false;
    }
  }

  const materiais = itens.filter((i) => i.controla_estoque && i.ativo);
  const baixos = materiais.filter((m) => situacaoDe(m) !== "ok");
  const visiveis = materiais.filter((m) => {
    if (filtro === "baixo" && situacaoDe(m) === "ok") return false;
    if (filtro === "ok" && situacaoDe(m) !== "ok") return false;
    return !busca.trim() || m.nome.toLowerCase().includes(busca.trim().toLowerCase());
  });

  return (
    <Layout>
      <CabecalhoPagina icone="estoque" titulo="Estoque do pátio" subtitulo="Quanto ainda tem de cada material. Quanto mais cheia a pilha, mais material disponível." />

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      {carregando ? (
        <Carregando texto="Carregando o estoque…" />
      ) : materiais.length === 0 ? (
        <div className="card">
          <EstadoVazio icone="estoque" titulo="Nenhum material com estoque" texto="Cadastre materiais como areia, brita e aterro para acompanhar o estoque aqui.">
            <Link to="/produtos" className="btn btn-primario"><Icone nome="mais" tamanho={22} /> Cadastrar material</Link>
          </EstadoVazio>
        </div>
      ) : (
        <>
          <div className="barra-filtros">
            <div className="busca">
              <Icone nome="busca" tamanho={22} />
              <input className="input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar material (ex.: areia vermelha)" aria-label="Buscar material" />
            </div>
            <div className="chips" role="group" aria-label="Filtrar por situação">
              <button type="button" className="chip" aria-pressed={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos ({materiais.length})</button>
              <button type="button" className="chip" aria-pressed={filtro === "baixo"} onClick={() => setFiltro("baixo")}>Acabando ({baixos.length})</button>
              <button type="button" className="chip" aria-pressed={filtro === "ok"} onClick={() => setFiltro("ok")}>Em dia ({materiais.length - baixos.length})</button>
            </div>
          </div>

          {visiveis.length === 0 ? (
            <div className="card"><EstadoVazio icone="busca" titulo="Nenhum material encontrado" texto="Tente outro nome ou mude o filtro." /></div>
          ) : (
            <div className="estoque-grid">
              {visiveis.map((m) => (
                <CartaoEstoque key={m.id} produto={m} onEntrada={registrarEntrada} />
              ))}
            </div>
          )}
        </>
      )}
    </Layout>
  );
}
