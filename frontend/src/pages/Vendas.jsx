import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { listarVendas, criarVenda } from "../services/vendas";
import { listarClientes } from "../services/clientes";
import { listarProdutos } from "../services/produtos";
import { moeda, data, precoPorUnidade, quantidadeComUnidade } from "../utils/formatar";

const ITEM_VAZIO = { produto_id: "", quantidade: 1 };

export default function Vendas() {
  const [vendas, setVendas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  const [clienteId, setClienteId] = useState("");
  const [tipo, setTipo] = useState("a_vista");
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);

  async function carregarTudo() {
    try {
      const [v, c, p] = await Promise.all([listarVendas(), listarClientes(), listarProdutos()]);
      setVendas(v);
      setClientes(c);
      setProdutos(p);
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarTudo();
  }, []);

  const produtosDisponiveis = produtos.filter((p) => p.quantidade_estoque > 0);

  function adicionarLinha() {
    setItens([...itens, { ...ITEM_VAZIO }]);
  }

  function removerLinha(indice) {
    setItens(itens.filter((_, i) => i !== indice));
  }

  function atualizarItem(indice, campo, valor) {
    setItens(itens.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)));
  }

  function calcularTotal() {
    return itens.reduce((total, item) => {
      const produto = produtos.find((p) => p.id === Number(item.produto_id));
      if (!produto) return total;
      return total + Number(produto.preco) * Number(item.quantidade || 0);
    }, 0);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setSucesso("");

    const itensValidos = itens.filter((i) => i.produto_id && Number(i.quantidade) > 0);
    if (!clienteId || itensValidos.length === 0) {
      setErro("Selecione um cliente e ao menos um material com quantidade.");
      return;
    }

    setEnviando(true);
    try {
      await criarVenda({
        cliente_id: Number(clienteId),
        tipo,
        itens: itensValidos.map((i) => ({ produto_id: Number(i.produto_id), quantidade: Number(i.quantidade) }))
      });
      setSucesso(tipo === "fiado" ? "Venda fiada registrada. O saldo do cliente foi atualizado." : "Venda registrada.");
      setClienteId("");
      setTipo("a_vista");
      setItens([{ ...ITEM_VAZIO }]);
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Layout>
      <h1>Vendas</h1>
      <p className="subtitulo">Venda à vista ou fiado, com um ou mais materiais</p>

      {!carregando && (clientes.length === 0 || produtos.length === 0) && (
        <div className="alerta-estoque">
          Para registrar uma venda, é preciso ter pelo menos um{" "}
          <Link to="/clientes">cliente</Link> e um <Link to="/produtos">material</Link> cadastrados.
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <h2>Nova venda</h2>
        <div className="form-grid">
          <label className="campo">
            Cliente *
            <select className="input" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
              <option value="">Selecione...</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Forma de pagamento *
            <select className="input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
              <option value="a_vista">À vista</option>
              <option value="fiado">Fiado</option>
            </select>
          </label>
        </div>

        <h3>Materiais</h3>
        {itens.map((item, indice) => (
          <div key={indice} className="linha-item">
            <label className="campo">
              Material
              <select className="input" value={item.produto_id} onChange={(e) => atualizarItem(indice, "produto_id", e.target.value)}>
                <option value="">Selecione...</option>
                {produtosDisponiveis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome} — {precoPorUnidade(p.preco, p.unidade)} (estoque: {quantidadeComUnidade(p.quantidade_estoque, p.unidade)})
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              Qtd.
              <input
                className="input"
                type="number"
                min="1"
                step="1"
                value={item.quantidade}
                onChange={(e) => atualizarItem(indice, "quantidade", e.target.value)}
              />
            </label>
            {itens.length > 1 ? (
              <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => removerLinha(indice)}>Remover</button>
            ) : (
              <span />
            )}
          </div>
        ))}
        <button type="button" className="btn btn-pequeno" onClick={adicionarLinha}>+ Adicionar material</button>

        <p className="total-venda"><strong>Total: {moeda(calcularTotal())}</strong></p>

        {erro && <div className="msg-erro">{erro}</div>}
        {sucesso && <div className="msg-sucesso">{sucesso}</div>}

        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? "Registrando..." : "Registrar venda"}
        </button>
      </form>

      <div className="card">
        <h2>Últimas vendas</h2>
        {carregando ? (
          <p className="vazio">Carregando...</p>
        ) : vendas.length === 0 ? (
          <p className="vazio">Nenhuma venda registrada ainda.</p>
        ) : (
          <>
            <div className="tabela-wrap">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Cliente</th>
                    <th>Itens</th>
                    <th>Tipo</th>
                    <th>Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {vendas.slice(0, 10).map((v) => (
                    <tr key={v.id}>
                      <td>{data(v.data_venda)}</td>
                      <td>{v.cliente_nome}</td>
                      <td>
                        <ul className="lista-itens">
                          {v.itens.map((item, i) => (
                            <li key={i}>{quantidadeComUnidade(item.quantidade, item.unidade)} — {item.produto_nome}</li>
                          ))}
                        </ul>
                      </td>
                      <td>{v.tipo === "a_vista" ? "À vista" : "Fiado"}</td>
                      <td>{moeda(v.valor_total)}</td>
                      <td>
                        {v.status === "quitado" ? (
                          <span className="badge badge-ok">Quitado</span>
                        ) : (
                          <span className="badge badge-aviso">Em aberto</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {vendas.length > 10 && (
              <p className="subtitulo" style={{ marginTop: "12px" }}>
                Mostrando as 10 mais recentes. Veja todas na aba <Link to="/historico">Histórico</Link>.
              </p>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
