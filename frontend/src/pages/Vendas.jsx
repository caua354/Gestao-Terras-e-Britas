import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarVendas, criarVenda } from "../services/vendas";
import { listarClientes } from "../services/clientes";
import { listarProdutos } from "../services/produtos";

export default function Vendas() {
  const [vendas, setVendas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");

  const [clienteId, setClienteId] = useState("");
  const [tipo, setTipo] = useState("a_vista");
  const [itens, setItens] = useState([{ produto_id: "", quantidade: 1 }]);

  async function carregarTudo() {
    setCarregando(true);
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

  function adicionarLinhaItem() {
    setItens([...itens, { produto_id: "", quantidade: 1 }]);
  }

  function removerLinhaItem(index) {
    setItens(itens.filter((_, i) => i !== index));
  }

  function atualizarItem(index, campo, valor) {
    const novos = [...itens];
    novos[index][campo] = valor;
    setItens(novos);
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

    const itensValidos = itens.filter((i) => i.produto_id && i.quantidade > 0);
    if (!clienteId || itensValidos.length === 0) {
      setErro("Selecione um cliente e ao menos um produto com quantidade.");
      return;
    }

    setEnviando(true);
    try {
      await criarVenda({
        cliente_id: Number(clienteId),
        tipo,
        itens: itensValidos.map((i) => ({ produto_id: Number(i.produto_id), quantidade: Number(i.quantidade) }))
      });
      setClienteId("");
      setTipo("a_vista");
      setItens([{ produto_id: "", quantidade: 1 }]);
      await carregarTudo();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div style={{ padding: "32px", maxWidth: "800px" }}>
      <Link to="/painel">&larr; Voltar ao painel</Link>
      <h1>Vendas</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "32px" }}>
        <label style={{ display: "block", marginBottom: "12px" }}>
          Cliente *
          <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} style={estiloInput}>
            <option value="">Selecione...</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>{c.nome}</option>
            ))}
          </select>
        </label>

        <label style={{ display: "block", marginBottom: "12px" }}>
          Tipo *
          <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={estiloInput}>
            <option value="a_vista">À vista</option>
            <option value="fiado">Fiado</option>
          </select>
        </label>

        <h3>Produtos</h3>
        {itens.map((item, index) => (
          <div key={index} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
            <select
              value={item.produto_id}
              onChange={(e) => atualizarItem(index, "produto_id", e.target.value)}
              style={{ ...estiloInput, flex: 2 }}
            >
              <option value="">Selecione o produto...</option>
              {produtos.map((p) => (
                <option key={p.id} value={p.id}>{p.nome} — R$ {Number(p.preco).toFixed(2)} (estoque: {p.quantidade_estoque})</option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              value={item.quantidade}
              onChange={(e) => atualizarItem(index, "quantidade", e.target.value)}
              style={{ ...estiloInput, flex: 1 }}
            />
            {itens.length > 1 && (
              <button type="button" onClick={() => removerLinhaItem(index)}>Remover</button>
            )}
          </div>
        ))}
        <button type="button" onClick={adicionarLinhaItem} style={{ marginBottom: "16px" }}>
          + Adicionar produto
        </button>

        <p><strong>Total estimado: R$ {calcularTotal().toFixed(2)}</strong></p>

        {erro && <p style={{ color: "#C0392B" }}>{erro}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Registrando..." : "Registrar venda"}
        </button>
      </form>

      <h2>Vendas registradas</h2>
      {carregando ? (
        <p>Carregando...</p>
      ) : vendas.length === 0 ? (
        <p>Nenhuma venda registrada ainda.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={estiloTh}>Cliente</th>
              <th style={estiloTh}>Tipo</th>
              <th style={estiloTh}>Total</th>
              <th style={estiloTh}>Status</th>
              <th style={estiloTh}>Data</th>
            </tr>
          </thead>
          <tbody>
            {vendas.map((v) => (
              <tr key={v.id}>
                <td style={estiloTd}>{v.cliente_nome}</td>
                <td style={estiloTd}>{v.tipo === "a_vista" ? "À vista" : "Fiado"}</td>
                <td style={estiloTd}>R$ {Number(v.valor_total).toFixed(2)}</td>
                <td style={estiloTd}>{v.status === "quitado" ? "Quitado" : "Em aberto"}</td>
                <td style={estiloTd}>{new Date(v.data_venda).toLocaleDateString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const estiloInput = { display: "block", width: "100%", padding: "8px", marginTop: "4px", border: "1px solid #ccc", borderRadius: "4px", boxSizing: "border-box" };
const estiloTh = { textAlign: "left", borderBottom: "2px solid #ddd", padding: "8px" };
const estiloTd = { borderBottom: "1px solid #eee", padding: "8px" };
