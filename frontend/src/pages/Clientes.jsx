import { useEffect, useRef, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import Icone from "../components/Icone";
import { listarClientes, criarCliente, atualizarCliente, obterExtrato, removerCliente, reativarCliente } from "../services/clientes";
import { listarVendas, registrarPagamento } from "../services/vendas";
import { moeda, data, FORMAS_PAGAMENTO, mascaraTelefone, mascaraCpfCnpj, linkWhatsApp, copiarTexto } from "../utils/formatar";

const FORM_VAZIO = { nome: "", telefone: "", cpf_cnpj: "", endereco: "" };
const restante = (v) => Number(v.valor_total) - Number(v.total_pago);

export default function Clientes() {
  const [clientes, setClientes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_VAZIO);
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [busca, setBusca] = useState("");
  const [extrato, setExtrato] = useState(null);
  const [pagamento, setPagamento] = useState(null);
  const painelRef = useRef(null);
  const [arquivados, setArquivados] = useState(false);
  const [remover, setRemover] = useState(null);

  async function carregar() {
    try {
      setClientes(await listarClientes(arquivados));
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }
  useEffect(() => { setCarregando(true); carregar(); }, [arquivados]);

  async function confirmarRemover() {
    const c = remover;
    setRemover(null); setErro(""); setSucesso("");
    try {
      const r = await removerCliente(c.id);
      setSucesso(r.mensagem);
      await carregar();
    } catch (err) { setErro(err.message); }
  }
  async function trazerDeVolta(c) {
    setErro(""); setSucesso("");
    try { const r = await reativarCliente(c.id); setSucesso(r.mensagem); await carregar(); }
    catch (err) { setErro(err.message); }
  }

  const digitosTel = form.telefone.replace(/\D/g, "");
  const digitosDoc = form.cpf_cnpj.replace(/\D/g, "");
  const erros = {};
  if (!form.nome.trim()) erros.nome = "Escreva o nome do cliente.";
  if (digitosTel.length < 10) erros.telefone = "Informe o telefone com DDD.";
  if (digitosDoc && digitosDoc.length !== 11 && digitosDoc.length !== 14) erros.cpf_cnpj = "CPF tem 11 números e CNPJ tem 14.";

  const atualizar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));

  function abrirNovo() {
    setErro(""); setSucesso(""); setEditandoId(null); setForm(FORM_VAZIO); setTentou(false); setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function iniciarEdicao(c) {
    setErro(""); setSucesso(""); setEditandoId(c.id); setTentou(false);
    setForm({ nome: c.nome, telefone: mascaraTelefone(c.telefone || ""), cpf_cnpj: mascaraCpfCnpj(c.cpf_cnpj || ""), endereco: c.endereco || "" });
    setMostrarForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function fecharForm() { setMostrarForm(false); setEditandoId(null); setForm(FORM_VAZIO); setTentou(false); }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (Object.keys(erros).length) { setErro("Confira os campos marcados em vermelho."); return; }
    const payload = { nome: form.nome.trim(), telefone: form.telefone, cpf_cnpj: digitosDoc || null, endereco: form.endereco.trim() || null };
    setEnviando(true);
    try {
      if (editandoId) { await atualizarCliente(editandoId, payload); setSucesso(`Dados de “${payload.nome}” atualizados.`); }
      else { await criarCliente(payload); setSucesso(`“${payload.nome}” foi cadastrado.`); }
      fecharForm();
      await carregar();
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  function rolarParaPainel() {
    setTimeout(() => painelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  async function abrirExtrato(cliente) {
    setErro(""); setSucesso(""); setPagamento(null);
    try {
      const r = await obterExtrato(cliente.id);
      setExtrato({ cliente, texto: r.texto });
      rolarParaPainel();
    } catch (err) { setErro(err.message); }
  }
  async function copiarExtrato() {
    const ok = await copiarTexto(extrato.texto);
    setSucesso(ok ? "Extrato copiado." : "Não foi possível copiar. Selecione o texto e copie manualmente.");
  }

  async function abrirPagamento(cliente) {
    setErro(""); setSucesso(""); setExtrato(null);
    try {
      const vendas = await listarVendas({ cliente_id: cliente.id, tipo: "fiado", status: "em_aberto" });
      if (!vendas.length) { setErro(`${cliente.nome} não tem nada em aberto.`); return; }
      const primeira = vendas[0];
      setPagamento({ cliente, vendas, vendaId: String(primeira.id), valor: restante(primeira).toFixed(2), forma: "pix" });
      rolarParaPainel();
    } catch (err) { setErro(err.message); }
  }
  function escolherVenda(vendaId) {
    const v = pagamento.vendas.find((x) => String(x.id) === vendaId);
    setPagamento({ ...pagamento, vendaId, valor: v ? restante(v).toFixed(2) : "" });
  }
  async function confirmarPagamento(e) {
    e.preventDefault();
    setErro("");
    const venda = pagamento.vendas.find((v) => String(v.id) === pagamento.vendaId);
    const valor = Number(String(pagamento.valor).replace(",", "."));
    if (!venda || !(valor > 0)) { setErro("Escolha a venda e informe um valor maior que zero."); return; }
    if (valor > restante(venda) + 0.001) { setErro(`O valor passa do que falta pagar (${moeda(restante(venda))}).`); return; }
    try {
      await registrarPagamento(venda.id, valor, pagamento.forma);
      setSucesso(`Pagamento de ${moeda(valor)} registrado para ${pagamento.cliente.nome}.`);
      setPagamento(null);
      await carregar();
    } catch (err) { setErro(err.message); }
  }

  const visiveis = clientes.filter((c) => {
    const t = busca.trim().toLowerCase();
    return !t || c.nome.toLowerCase().includes(t) || (c.telefone || "").includes(t.replace(/\D/g, "") || "§");
  });

  return (
    <Layout>
      <CabecalhoPagina icone="clientes" titulo="Clientes" subtitulo="Cadastro, quanto cada um deve e cobrança pelo WhatsApp.">
        {!mostrarForm && <button type="button" className="btn btn-primario" onClick={abrirNovo}><Icone nome="mais" tamanho={22} /> Novo cliente</button>}
      </CabecalhoPagina>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      {mostrarForm && (
        <form onSubmit={handleSubmit} className="card" noValidate>
          <h2>{editandoId ? "Editar cliente" : "Novo cliente"}</h2>
          <div className="form-grid">
            <Campo rotulo="Nome" obrigatorio erro={tentou ? erros.nome : ""}>
              <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} placeholder="Nome do cliente ou empresa" aria-invalid={tentou && !!erros.nome} />
            </Campo>
            <Campo rotulo="WhatsApp / telefone" obrigatorio erro={tentou ? erros.telefone : ""}>
              <input className="input" inputMode="tel" value={form.telefone} onChange={(e) => atualizar("telefone", mascaraTelefone(e.target.value))} placeholder="(61) 99999-9999" aria-invalid={tentou && !!erros.telefone} />
            </Campo>
            <Campo rotulo="CPF ou CNPJ" erro={tentou ? erros.cpf_cnpj : ""} dica="Opcional.">
              <input className="input" inputMode="numeric" value={form.cpf_cnpj} onChange={(e) => atualizar("cpf_cnpj", mascaraCpfCnpj(e.target.value))} aria-invalid={tentou && !!erros.cpf_cnpj} />
            </Campo>
            <Campo rotulo="Endereço ou obra" dica="Opcional. Ajuda na entrega.">
              <input className="input" value={form.endereco} onChange={(e) => atualizar("endereco", e.target.value)} />
            </Campo>
          </div>
          <div className="acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando}><Icone nome="check" tamanho={22} /> {enviando ? "Salvando…" : editandoId ? "Salvar alterações" : "Cadastrar cliente"}</button>
            <button type="button" className="btn" onClick={fecharForm}>Cancelar</button>
          </div>
        </form>
      )}

      <div ref={painelRef}>
        {extrato && (
          <div className="card">
            <h2>Extrato de {extrato.cliente.nome}</h2>
            <textarea className="input" readOnly value={extrato.texto} rows={9} aria-label="Texto do extrato" />
            <div className="acoes">
              <a className="btn btn-whatsapp" href={linkWhatsApp(extrato.cliente.telefone, extrato.texto)} target="_blank" rel="noreferrer"><Icone nome="whatsapp" tamanho={22} /> Enviar pelo WhatsApp</a>
              <button type="button" className="btn" onClick={copiarExtrato}><Icone nome="copiar" tamanho={20} /> Copiar texto</button>
              <button type="button" className="btn" onClick={() => setExtrato(null)}>Fechar</button>
            </div>
          </div>
        )}

        {pagamento && (
          <form className="card" onSubmit={confirmarPagamento} noValidate>
            <h2>Receber pagamento de {pagamento.cliente.nome}</h2>
            <div className="form-grid">
              <Campo rotulo="Qual venda?">
                <select className="input" value={pagamento.vendaId} onChange={(e) => escolherVenda(e.target.value)}>
                  {pagamento.vendas.map((v) => <option key={v.id} value={v.id}>Venda #{v.id} de {data(v.data_venda)} — falta {moeda(restante(v))}</option>)}
                </select>
              </Campo>
              <Campo rotulo="Valor recebido (R$)" obrigatorio>
                <input className="input" type="number" inputMode="decimal" step="0.01" min="0" value={pagamento.valor} onChange={(e) => setPagamento({ ...pagamento, valor: e.target.value })} />
              </Campo>
              <Campo rotulo="Como pagou?">
                <select className="input" value={pagamento.forma} onChange={(e) => setPagamento({ ...pagamento, forma: e.target.value })}>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
                </select>
              </Campo>
            </div>
            <div className="acoes">
              <button type="submit" className="btn btn-primario"><Icone nome="dinheiro" tamanho={22} /> Registrar pagamento</button>
              <button type="button" className="btn" onClick={() => escolherVenda(pagamento.vendaId)}>Pagar tudo o que falta</button>
              <button type="button" className="btn" onClick={() => setPagamento(null)}>Cancelar</button>
            </div>
          </form>
        )}
      </div>

      <div className="card">
        <div className="chips" role="group" aria-label="Quais clientes mostrar" style={{ marginBottom: 14 }}>
          <button type="button" className="chip" aria-pressed={!arquivados} onClick={() => setArquivados(false)}>Clientes</button>
          <button type="button" className="chip" aria-pressed={arquivados} onClick={() => setArquivados(true)}>Arquivados</button>
        </div>
        <div className="barra-filtros">
          <div className="busca">
            <Icone nome="busca" tamanho={22} />
            <input className="input" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome ou telefone…" aria-label="Buscar cliente" />
          </div>
        </div>
        {carregando ? <Carregando texto="Carregando os clientes…" /> : clientes.length === 0 ? (
          <EstadoVazio icone="clientes" titulo={arquivados ? "Nenhum cliente arquivado" : "Nenhum cliente cadastrado"} texto={arquivados ? "Quando você arquivar um cliente, ele aparece aqui." : "Cadastre quem compra de você para registrar vendas e cobrar pelo WhatsApp."}>
            {!arquivados && <button type="button" className="btn btn-primario" onClick={abrirNovo}><Icone nome="mais" tamanho={22} /> Cadastrar o primeiro cliente</button>}
          </EstadoVazio>
        ) : visiveis.length === 0 ? (
          <EstadoVazio icone="busca" titulo="Nenhum cliente encontrado" texto="Confira o nome ou o telefone digitado." />
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead><tr><th>Cliente</th><th>WhatsApp</th><th className="num">A receber</th><th>Ações</th></tr></thead>
              <tbody>
                {visiveis.map((c) => {
                  const deve = Number(c.saldo_devedor) > 0;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="celula-item">
                          <span className="avatar" aria-hidden="true">{c.nome.trim().charAt(0).toUpperCase()}</span>
                          <div><strong>{c.nome}</strong>{c.endereco && <small>{c.endereco}</small>}</div>
                        </div>
                      </td>
                      <td>
                        <a className="link-whatsapp" href={linkWhatsApp(c.telefone, `Olá, ${c.nome}!`)} target="_blank" rel="noreferrer" aria-label={`Abrir WhatsApp de ${c.nome}`}>
                          <Icone nome="whatsapp" tamanho={22} /> {mascaraTelefone(c.telefone || "")}
                        </a>
                      </td>
                      <td className="num">{deve ? <span className="badge badge-erro">{moeda(c.saldo_devedor)}</span> : <span className="badge badge-ok"><Icone nome="check" tamanho={16} /> Em dia</span>}</td>
                      <td>
                        {arquivados ? (
                          <div className="acoes">
                            <button type="button" className="btn btn-pequeno btn-primario" onClick={() => trazerDeVolta(c)}><Icone nome="voltar" tamanho={18} /> Trazer de volta</button>
                          </div>
                        ) : (
                          <div className="acoes">
                            <button type="button" className="btn btn-pequeno" onClick={() => abrirExtrato(c)}><Icone nome="extrato" tamanho={18} /> Cobrar</button>
                            {deve && <button type="button" className="btn btn-pequeno btn-primario" onClick={() => abrirPagamento(c)}><Icone nome="dinheiro" tamanho={18} /> Receber</button>}
                            <button type="button" className="btn btn-pequeno" onClick={() => iniciarEdicao(c)}><Icone nome="editar" tamanho={18} /> Editar</button>
                            <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setRemover(c)}><Icone nome="lixeira" tamanho={18} /> {c.tem_historico ? "Arquivar" : "Excluir"}</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Confirmar
        aberto={!!remover}
        perigo
        titulo={remover?.tem_historico ? "Arquivar este cliente?" : "Excluir este cliente?"}
        texto={remover ? (remover.tem_historico
          ? `${remover.nome} tem vendas registradas, então ele não é apagado: só some da lista e da tela de vender. As vendas antigas continuam no histórico e você pode trazê-lo de volta em “Arquivados”.`
          : `${remover.nome} ainda não tem nenhuma venda e será apagado de vez. Não dá para desfazer.`) : ""}
        rotuloConfirmar={remover?.tem_historico ? "Sim, arquivar" : "Sim, excluir"}
        onConfirmar={confirmarRemover}
        onCancelar={() => setRemover(null)}
      />
    </Layout>
  );
}
