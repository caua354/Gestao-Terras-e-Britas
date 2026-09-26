import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarProdutos, criarProduto, atualizarProduto, excluirProduto } from "../services/produtos";

const FORM_VAZIO = { nome: "", preco: "", quantidade_estoque: "", estoque_minimo: "5", foto_url: "" };

export default function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  async function carregarProdutos() {
    setCarregando(true);
    try {
      setProdutos(await listarProdutos());
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarProdutos();
  }, []);

  function iniciarEdicao(produto) {
    setEditandoId(produto.id);
    setForm({
      nome: produto.nome,
      preco: produto.preco,
      quantidade_estoque: produto.quantidade_estoque,
      estoque_minimo: produto.estoque_minimo,
      foto_url: produto.foto_url || ""
    });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(FORM_VAZIO);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!form.nome || !form.preco || !form.quantidade_estoque) {
      setErro("Nome, preço e quantidade são obrigatórios.");
      return;
    }

    const payload = {
      nome: form.nome,
      preco: Number(form.preco),
      quantidade_estoque: Number(form.quantidade_estoque),
      estoque_minimo: Number(form.estoque_minimo) || 5,
      foto_url: form.foto_url || null
    };

    setEnviando(true);
    try {
      if (editandoId) {
        await atualizarProduto(editandoId, payload);
      } else {
        await criarProduto(payload);
      }
      cancelarEdicao();
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function handleExcluir(id) {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return;
    setErro("");
    try {
      await excluirProduto(id);
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <div style={{ padding: "32px", maxWidth: "700px" }}>
      <Link to="/painel">&larr; Voltar ao painel</Link>
      <h1>Produtos</h1>

      <form onSubmit={handleSubmit} style={{ marginBottom: "32px" }}>
        <div style={{ display: "grid", gap: "12px", marginBottom: "12px" }}>
          <label>
            Nome *
            <input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} style={estiloInput} />
          </label>
          <label>
            Preço (R$) *
            <input type="number" step="0.01" value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} style={estiloInput} />
          </label>
          <label>
            Quantidade em estoque *
            <input type="number" value={form.quantidade_estoque} onChange={(e) => setForm({ ...form, quantidade_estoque: e.target.value })} style={estiloInput} />
          </label>
          <label>
            Estoque mínimo (para alerta)
            <input type="number" value={form.estoque_minimo} onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })} style={estiloInput} />
          </label>
          <label>
            URL da foto (opcional)
            <input value={form.foto_url} onChange={(e) => setForm({ ...form, foto_url: e.target.value })} style={estiloInput} />
          </label>
        </div>

        {erro && <p style={{ color: "#C0392B" }}>{erro}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? "Salvando..." : editandoId ? "Salvar edição" : "Cadastrar produto"}
        </button>
        {editandoId && (
          <button type="button" onClick={cancelarEdicao} style={{ marginLeft: "8px" }}>
            Cancelar
          </button>
        )}
      </form>

      <h2>Produtos cadastrados</h2>
      {carregando ? (
        <p>Carregando...</p>
      ) : produtos.length === 0 ? (
        <p>Nenhum produto cadastrado ainda.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={estiloTh}>Nome</th>
              <th style={estiloTh}>Preço</th>
              <th style={estiloTh}>Estoque</th>
              <th style={estiloTh}>Situação</th>
              <th style={estiloTh}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {produtos.map((p) => (
              <tr key={p.id}>
                <td style={estiloTd}>{p.nome}</td>
                <td style={estiloTd}>R$ {Number(p.preco).toFixed(2)}</td>
                <td style={estiloTd}>{p.quantidade_estoque}</td>
                <td style={estiloTd}>
                  {p.estoque_baixo ? <span style={{ color: "#C0392B", fontWeight: "bold" }}>⚠ Estoque baixo</span> : "OK"}
                </td>
                <td style={estiloTd}>
                  <button onClick={() => iniciarEdicao(p)}>Editar</button>{" "}
                  <button onClick={() => handleExcluir(p.id)}>Excluir</button>
                </td>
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
