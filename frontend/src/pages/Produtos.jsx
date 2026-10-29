import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { listarProdutos, criarProduto, atualizarProduto, excluirProduto } from "../services/produtos";
import { UNIDADES, quantidadeComUnidade, precoPorUnidade } from "../utils/formatar";

const FORM_VAZIO = { nome: "", preco: "", quantidade_estoque: "", estoque_minimo: "5", unidade: "un", descricao: "", foto_url: "" };

export default function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [form, setForm] = useState(FORM_VAZIO);
  const [editandoId, setEditandoId] = useState(null);

  async function carregarProdutos() {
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

  function atualizar(campo, valor) {
    setForm({ ...form, [campo]: valor });
  }

  function iniciarEdicao(produto) {
    setErro("");
    setSucesso("");
    setEditandoId(produto.id);
    setForm({
      nome: produto.nome,
      preco: produto.preco,
      quantidade_estoque: produto.quantidade_estoque,
      estoque_minimo: produto.estoque_minimo,
      unidade: produto.unidade || "un",
      descricao: produto.descricao || "",
      foto_url: produto.foto_url || ""
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(FORM_VAZIO);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setSucesso("");

    if (!form.nome || form.preco === "" || form.quantidade_estoque === "") {
      setErro("Nome, preço e quantidade são obrigatórios.");
      return;
    }

    const payload = {
      nome: form.nome,
      preco: Number(form.preco),
      quantidade_estoque: Number(form.quantidade_estoque),
      estoque_minimo: form.estoque_minimo === "" ? 5 : Number(form.estoque_minimo),
      unidade: form.unidade,
      descricao: form.descricao || null,
      foto_url: form.foto_url || null
    };

    setEnviando(true);
    try {
      if (editandoId) {
        await atualizarProduto(editandoId, payload);
        setSucesso("Material atualizado.");
      } else {
        await criarProduto(payload);
        setSucesso("Material cadastrado.");
      }
      cancelarEdicao();
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  async function handleExcluir(produto) {
    if (!window.confirm(`Excluir o material "${produto.nome}"?`)) return;
    setErro("");
    setSucesso("");
    try {
      await excluirProduto(produto.id);
      setSucesso("Material excluído.");
      await carregarProdutos();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <Layout>
      <h1>Materiais</h1>
      <p className="subtitulo">Estoque de materiais e serviços que aparecem no catálogo</p>

      <form onSubmit={handleSubmit} className="card">
        <h2>{editandoId ? "Editar material" : "Novo material"}</h2>
        <div className="form-grid">
          <label className="campo">
            Nome *
            <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} />
          </label>
          <label className="campo">
            Preço (R$) *
            <input className="input" type="number" step="0.01" min="0" value={form.preco} onChange={(e) => atualizar("preco", e.target.value)} />
          </label>
          <label className="campo">
            Vendido por *
            <select className="input" value={form.unidade} onChange={(e) => atualizar("unidade", e.target.value)}>
              {UNIDADES.map((u) => (
                <option key={u.valor} value={u.valor}>{u.nome}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Quantidade em estoque * <span className="dica">— na unidade escolhida</span>
            <input className="input" type="number" min="0" step="1" value={form.quantidade_estoque} onChange={(e) => atualizar("quantidade_estoque", e.target.value)} />
          </label>
          <label className="campo">
            Estoque mínimo <span className="dica">— avisa quando chegar nesse valor</span>
            <input className="input" type="number" min="0" step="1" value={form.estoque_minimo} onChange={(e) => atualizar("estoque_minimo", e.target.value)} />
          </label>
          <label className="campo">
            Descrição <span className="dica">— aparece no catálogo</span>
            <input className="input" value={form.descricao} onChange={(e) => atualizar("descricao", e.target.value)} placeholder="Ex.: Brita 1, entrega por caminhão" />
          </label>
          <label className="campo">
            URL da foto <span className="dica">— opcional</span>
            <input className="input" value={form.foto_url} onChange={(e) => atualizar("foto_url", e.target.value)} placeholder="https://..." />
          </label>
        </div>

        {erro && <div className="msg-erro">{erro}</div>}
        {sucesso && <div className="msg-sucesso">{sucesso}</div>}

        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={enviando}>
            {enviando ? "Salvando..." : editandoId ? "Salvar edição" : "Cadastrar material"}
          </button>
          {editandoId && (
            <button type="button" className="btn" onClick={cancelarEdicao}>Cancelar</button>
          )}
        </div>
      </form>

      <div className="card">
        <h2>Materiais cadastrados</h2>
        {carregando ? (
          <p className="vazio">Carregando...</p>
        ) : produtos.length === 0 ? (
          <p className="vazio">Nenhum material cadastrado ainda.</p>
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Preço</th>
                  <th>Estoque</th>
                  <th>Situação</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {produtos.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nome}</td>
                    <td>{precoPorUnidade(p.preco, p.unidade)}</td>
                    <td>{quantidadeComUnidade(p.quantidade_estoque, p.unidade)}</td>
                    <td>
                      {p.estoque_baixo ? (
                        <span className="badge badge-aviso">Estoque baixo</span>
                      ) : (
                        <span className="badge badge-ok">OK</span>
                      )}
                    </td>
                    <td>
                      <div className="acoes">
                        <button className="btn btn-pequeno" onClick={() => iniciarEdicao(p)}>Editar</button>
                        <button className="btn btn-pequeno btn-perigo" onClick={() => handleExcluir(p)}>Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
