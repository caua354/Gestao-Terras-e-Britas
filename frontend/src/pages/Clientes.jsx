import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { listarClientes, criarCliente, obterExtrato } from "../services/clientes";
import { listarVendas, registrarPagamento } from "../services/vendas";
import { moeda, data, linkWhatsApp, copiarTexto } from "../utils/formatar";

const FORM_VAZIO = { nome: "", telefone: "", endereco: "" };

function restante(venda) {
  return Number(venda.valor_total) - Number(venda.total_pago);
}

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [form, setForm] = useState(FORM_VAZIO);
  const [extrato, setExtrato] = useState(null); // { cliente, texto }
  const [pagamento, setPagamento] = useState(null); // { cliente, vendas, vendaId, valor, carregando }

  async function carregarClientes() {
    try {
      setClientes(await listarClientes());
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarClientes();
  }, []);

  function atualizar(campo, valor) {
    setForm({ ...form, [campo]: valor });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setSucesso("");

    if (!form.nome || !form.telefone) {
      setErro("Nome e telefone são obrigatórios.");
      return;
    }

    setEnviando(true);
    try {
      await criarCliente({ nome: form.nome, telefone: form.telefone, endereco: form.endereco || null });
      setForm(FORM_VAZIO);
      setSucesso("Cliente cadastrado.");
      await carregarClientes();
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  // RF05 — gera o extrato de cobrança do cliente
  async function handleExtrato(cliente) {
    setErro("");
    setSucesso("");
    setPagamento(null);
    try {
      const resposta = await obterExtrato(cliente.id);
      setExtrato({ cliente, texto: resposta.texto });
    } catch (err) {
      setErro(err.message);
    }
  }

  async function handleCopiarExtrato() {
    const ok = await copiarTexto(extrato.texto);
    setSucesso(ok ? "Extrato copiado. Cole no WhatsApp para enviar." : "");
    if (!ok) setErro("Não foi possível copiar automaticamente. Selecione o texto e copie manualmente.");
  }

  // RF04 — abre o painel de pagamento com as vendas fiadas em aberto do cliente
  async function abrirPagamento(cliente) {
    setErro("");
    setSucesso("");
    setExtrato(null);
    setPagamento({ cliente, vendas: [], vendaId: "", valor: "", carregando: true });
    try {
      const vendas = await listarVendas({ cliente_id: cliente.id, tipo: "fiado", status: "aberto" });
      const primeira = vendas[0];
      setPagamento({
        cliente,
        vendas,
        vendaId: primeira ? String(primeira.id) : "",
        valor: primeira ? restante(primeira).toFixed(2) : "",
        carregando: false
      });
    } catch (err) {
      setPagamento(null);
      setErro(err.message);
    }
  }

  function escolherVenda(vendaId) {
    const venda = pagamento.vendas.find((v) => String(v.id) === vendaId);
    setPagamento({ ...pagamento, vendaId, valor: venda ? restante(venda).toFixed(2) : "" });
  }

  async function confirmarPagamento(e) {
    e.preventDefault();
    setErro("");
    if (!pagamento.vendaId || !(Number(pagamento.valor) > 0)) {
      setErro("Escolha a venda e informe um valor maior que zero.");
      return;
    }
    try {
      await registrarPagamento(Number(pagamento.vendaId), Number(pagamento.valor));
      setSucesso("Pagamento registrado.");
      setPagamento(null);
      await carregarClientes();
    } catch (err) {
      setErro(err.message);
    }
  }

  return (
    <Layout>
      <h1>Clientes</h1>
      <p className="subtitulo">Cadastro, saldo a receber e cobrança</p>

      <form onSubmit={handleSubmit} className="card">
        <h2>Novo cliente</h2>
        <div className="form-grid">
          <label className="campo">
            Nome *
            <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} />
          </label>
          <label className="campo">
            Telefone / WhatsApp *
            <input className="input" value={form.telefone} onChange={(e) => atualizar("telefone", e.target.value)} placeholder="(61) 99999-9999" />
          </label>
          <label className="campo">
            Endereço <span className="dica">— opcional</span>
            <input className="input" value={form.endereco} onChange={(e) => atualizar("endereco", e.target.value)} />
          </label>
        </div>

        {erro && <div className="msg-erro">{erro}</div>}
        {sucesso && <div className="msg-sucesso">{sucesso}</div>}

        <button type="submit" className="btn btn-primario" disabled={enviando}>
          {enviando ? "Salvando..." : "Cadastrar cliente"}
        </button>
      </form>

      {extrato && (
        <div className="card">
          <h2>Extrato de {extrato.cliente.nome}</h2>
          <textarea className="input" readOnly value={extrato.texto} rows={8} />
          <div className="acoes" style={{ marginTop: "12px" }}>
            <button className="btn btn-primario" onClick={handleCopiarExtrato}>Copiar texto</button>
            <a className="btn btn-whatsapp" href={linkWhatsApp(extrato.cliente.telefone, extrato.texto)} target="_blank" rel="noreferrer">
              Enviar pelo WhatsApp
            </a>
            <button className="btn" onClick={() => setExtrato(null)}>Fechar</button>
          </div>
        </div>
      )}

      {pagamento && (
        <form onSubmit={confirmarPagamento} className="card">
          <h2>Registrar pagamento — {pagamento.cliente.nome}</h2>
          {pagamento.carregando ? (
            <p className="vazio">Carregando vendas em aberto...</p>
          ) : pagamento.vendas.length === 0 ? (
            <>
              <p className="vazio">Este cliente não tem vendas fiadas em aberto.</p>
              <button type="button" className="btn" onClick={() => setPagamento(null)}>Fechar</button>
            </>
          ) : (
            <>
              <div className="form-grid">
                <label className="campo">
                  Venda
                  <select className="input" value={pagamento.vendaId} onChange={(e) => escolherVenda(e.target.value)}>
                    {pagamento.vendas.map((v) => (
                      <option key={v.id} value={v.id}>
                        Venda #{v.id} de {data(v.data_venda)} — restam {moeda(restante(v))}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="campo">
                  Valor pago (R$)
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    min="0"
                    value={pagamento.valor}
                    onChange={(e) => setPagamento({ ...pagamento, valor: e.target.value })}
                  />
                </label>
              </div>
              <div className="acoes">
                <button type="submit" className="btn btn-primario">Confirmar pagamento</button>
                <button type="button" className="btn" onClick={() => setPagamento(null)}>Cancelar</button>
              </div>
            </>
          )}
        </form>
      )}

      <div className="card">
        <h2>Clientes cadastrados</h2>
        {carregando ? (
          <p className="vazio">Carregando...</p>
        ) : clientes.length === 0 ? (
          <p className="vazio">Nenhum cliente cadastrado ainda.</p>
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Saldo a receber</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr key={c.id}>
                    <td>{c.nome}</td>
                    <td>{c.telefone}</td>
                    <td>
                      {Number(c.saldo_devedor) > 0 ? (
                        <span className="badge badge-erro">{moeda(c.saldo_devedor)}</span>
                      ) : (
                        <span className="badge badge-ok">Em dia</span>
                      )}
                    </td>
                    <td>
                      <div className="acoes">
                        <button className="btn btn-pequeno" onClick={() => handleExtrato(c)}>Gerar extrato</button>
                        <button className="btn btn-pequeno" onClick={() => abrirPagamento(c)}>Registrar pagamento</button>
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
