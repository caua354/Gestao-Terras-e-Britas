import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import Marca from "../components/Marca";
import Icone from "../components/Icone";
import { empresa } from "../empresa";
import { listarPropostas, criarProposta, atualizarProposta, mudarStatusProposta, excluirProposta } from "../services/propostas";
import { listarClientes } from "../services/clientes";
import { listarProdutos } from "../services/produtos";
import { moeda, numero, data, dataSimples, hojeISO, somarDias, mascaraTelefone, linkWhatsApp, statusProposta, STATUS_PROPOSTA, UNIDADES, simboloUnidade, unidadeInfo, quantidadeComUnidade } from "../utils/formatar";

const num = (v) => Number(String(v).replace(",", "."));
const CONDICOES_PADRAO = "Pagamento a combinar. Entrega em até 2 dias úteis após a confirmação. Preço sujeito a alteração após a validade.";
const ITEM_VAZIO = { produto_id: "", descricao: "", quantidade: "1", unidade: "m3", preco: "" };
const subtotal = (i) => Math.round((num(i.quantidade) || 0) * (num(i.preco) || 0) * 100) / 100;

function textoWhatsApp(p) {
  const linhas = p.itens.map((i) => `• ${quantidadeComUnidade(i.quantidade, i.unidade)} de ${i.descricao} — ${moeda(i.quantidade * i.preco_unitario)}`);
  return [
    `Olá, ${p.cliente_nome}! Segue a proposta da ${empresa.nomeCompleto}:`,
    p.titulo ? `\n*${p.titulo}*` : "",
    "",
    ...linhas,
    "",
    `*Total: ${moeda(p.valor_total)}*`,
    p.validade ? `Válida até ${dataSimples(p.validade)}.` : "",
    p.condicoes ? `\n${p.condicoes}` : "",
    p.observacao ? `\n${p.observacao}` : "",
    `\nQualquer dúvida, é só chamar. ${empresa.telefone}`
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

export default function Propostas() {
  const [propostas, setPropostas] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [modo, setModo] = useState("lista"); // lista | form | ver
  const [atual, setAtual] = useState(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [excluir, setExcluir] = useState(null);

  // formulário
  const [editandoId, setEditandoId] = useState(null);
  const [clienteId, setClienteId] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [titulo, setTitulo] = useState("");
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);
  const [validade, setValidade] = useState(somarDias(hojeISO(), 7));
  const [condicoes, setCondicoes] = useState(CONDICOES_PADRAO);
  const [obs, setObs] = useState("");
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);

  async function carregar() {
    try {
      const [p, c, pr] = await Promise.all([listarPropostas(), listarClientes(), listarProdutos()]);
      setPropostas(p); setClientes(c); setProdutos(pr.filter((x) => x.ativo));
    } catch (e) { setErro(e.message); setPropostas([]); }
  }
  useEffect(() => { carregar(); }, []);

  function novaProposta() {
    setEditandoId(null); setClienteId(""); setNome(""); setTelefone(""); setTitulo("");
    setItens([{ ...ITEM_VAZIO }]); setValidade(somarDias(hojeISO(), 7)); setCondicoes(CONDICOES_PADRAO); setObs(""); setTentou(false);
    setModo("form"); window.scrollTo({ top: 0 });
  }

  function editar(p) {
    setEditandoId(p.id); setClienteId(p.cliente_id ? String(p.cliente_id) : ""); setNome(p.cliente_nome);
    setTelefone(mascaraTelefone(p.cliente_telefone || "")); setTitulo(p.titulo || "");
    setItens(p.itens.map((i) => ({ produto_id: i.produto_id ? String(i.produto_id) : "", descricao: i.descricao, quantidade: String(i.quantidade), unidade: i.unidade, preco: String(i.preco_unitario) })));
    setValidade(p.validade || ""); setCondicoes(p.condicoes || ""); setObs(p.observacao || ""); setTentou(false);
    setModo("form"); window.scrollTo({ top: 0 });
  }

  function escolherCliente(id) {
    setClienteId(id);
    const c = clientes.find((x) => x.id === Number(id));
    if (c) { setNome(c.nome); setTelefone(mascaraTelefone(c.telefone || "")); }
  }

  function escolherProduto(idx, id) {
    const p = produtos.find((x) => x.id === Number(id));
    setItens((l) => l.map((x, i) => i !== idx ? x : p
      ? { ...x, produto_id: String(p.id), descricao: p.nome, unidade: p.unidade, preco: Number(p.preco) > 0 ? String(p.preco) : "" }
      : { ...x, produto_id: "" }));
  }
  const atualizarItem = (idx, campo, valor) => setItens((l) => l.map((x, i) => (i === idx ? { ...x, [campo]: valor } : x)));

  const total = itens.reduce((t, i) => t + subtotal(i), 0);
  const itemInvalido = (i) => !i.descricao.trim() || !(num(i.quantidade) > 0) || i.preco === "" || !(num(i.preco) >= 0);

  async function salvar(e, depois) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!nome.trim()) { setErro("Escreva para quem é a proposta."); return; }
    if (itens.some(itemInvalido)) { setErro("Confira os itens marcados em vermelho."); return; }
    const corpo = {
      cliente_id: clienteId ? Number(clienteId) : undefined,
      cliente_nome: nome.trim(),
      cliente_telefone: telefone || undefined,
      titulo: titulo.trim() || undefined,
      itens: itens.map((i) => ({ produto_id: i.produto_id ? Number(i.produto_id) : undefined, descricao: i.descricao.trim(), quantidade: num(i.quantidade), unidade: i.unidade, preco_unitario: num(i.preco) })),
      validade: validade || undefined,
      condicoes: condicoes.trim() || undefined,
      observacao: obs.trim() || undefined,
      status: editandoId ? (propostas.find((p) => p.id === editandoId)?.status || "rascunho") : "rascunho"
    };
    setSalvando(true);
    try {
      const salva = editandoId ? await atualizarProposta(editandoId, corpo) : await criarProposta(corpo);
      await carregar();
      if (depois === "ver") { setAtual(salva); setModo("ver"); } else { setModo("lista"); setSucesso("Proposta salva."); }
      window.scrollTo({ top: 0 });
    } catch (err) { setErro(err.message); }
    finally { setSalvando(false); }
  }

  async function marcar(p, status) {
    try {
      const nova = await mudarStatusProposta(p.id, status);
      setPropostas((l) => l.map((x) => (x.id === nova.id ? nova : x)));
      if (atual && atual.id === nova.id) setAtual(nova);
      return nova;
    } catch (err) { setErro(err.message); return null; }
  }

  async function enviarWhatsApp(p) {
    const tel = p.cliente_telefone;
    if (!tel) { setErro("Esta proposta não tem telefone do cliente. Toque em “Editar” e preencha o WhatsApp."); return; }
    window.open(linkWhatsApp(tel, textoWhatsApp(p)), "_blank", "noopener");
    if (p.status === "rascunho") await marcar(p, "enviada");
  }

  async function confirmarExcluir() {
    const p = excluir; setExcluir(null);
    try { await excluirProposta(p.id); setSucesso("Proposta apagada."); if (modo === "ver") setModo("lista"); carregar(); }
    catch (err) { setErro(err.message); }
  }

  // ---------- Tela: ver / imprimir ----------
  if (modo === "ver" && atual) {
    const p = atual;
    const s = statusProposta(p.status);
    return (
      <Layout>
        <div className="nao-imprimir">
          <CabecalhoPagina icone="proposta" titulo={`Proposta #${p.id}`} subtitulo="Confira, envie ao cliente ou imprima.">
            <button type="button" className="btn" onClick={() => setModo("lista")}><Icone nome="voltar" tamanho={20} /> Voltar</button>
          </CabecalhoPagina>
          <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>
          <div className="card acoes-proposta">
            <button type="button" className="btn btn-whatsapp" onClick={() => enviarWhatsApp(p)}><Icone nome="whatsapp" tamanho={24} /> Enviar pelo WhatsApp</button>
            <button type="button" className="btn btn-primario" onClick={() => window.print()}><Icone nome="imprimir" tamanho={22} /> Imprimir ou salvar PDF</button>
            <button type="button" className="btn" onClick={() => editar(p)}><Icone nome="editar" tamanho={20} /> Editar</button>
            <span className={`badge ${s.classe}`}>{s.rotulo}</span>
          </div>
          <div className="card">
            <span className="campo-rotulo">O cliente respondeu? Marque aqui:</span>
            <div className="chips" role="group" aria-label="Situação da proposta">
              {Object.entries(STATUS_PROPOSTA).map(([v, st]) => <button key={v} type="button" className="chip" aria-pressed={p.status === v} onClick={() => marcar(p, v)}>{st.rotulo}</button>)}
            </div>
          </div>
        </div>

        <article className="proposta-doc">
          <header className="proposta-doc-topo">
            <Marca />
            <div className="proposta-doc-contato">
              <div>{empresa.endereco}</div>
              <div>{empresa.telefone} · {empresa.instagramUsuario}</div>
            </div>
          </header>
          <h2 className="proposta-doc-titulo">Proposta comercial</h2>
          {p.titulo && <p className="proposta-doc-assunto">{p.titulo}</p>}
          <dl className="proposta-doc-dados">
            <div><dt>Para</dt><dd>{p.cliente_nome}{p.cliente_telefone ? ` · ${mascaraTelefone(p.cliente_telefone)}` : ""}</dd></div>
            <div><dt>Data</dt><dd>{data(p.criado_em)}</dd></div>
            {p.validade && <div><dt>Válida até</dt><dd>{dataSimples(p.validade)}</dd></div>}
          </dl>
          <table className="tabela proposta-doc-tabela">
            <thead><tr><th>Descrição</th><th className="num">Qtd.</th><th className="num">Preço</th><th className="num">Total</th></tr></thead>
            <tbody>
              {p.itens.map((i, k) => (
                <tr key={k}><td>{i.descricao}</td><td className="num">{quantidadeComUnidade(i.quantidade, i.unidade)}</td><td className="num">{moeda(i.preco_unitario)}</td><td className="num">{moeda(i.quantidade * i.preco_unitario)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><th colSpan={3}>Total</th><th className="num">{moeda(p.valor_total)}</th></tr></tfoot>
          </table>
          {p.condicoes && <><h3>Condições</h3><p className="proposta-doc-texto">{p.condicoes}</p></>}
          {p.observacao && <><h3>Observações</h3><p className="proposta-doc-texto">{p.observacao}</p></>}
          <footer className="proposta-doc-rodape">{empresa.nomeCompleto} · {empresa.telefone}</footer>
        </article>
      </Layout>
    );
  }

  // ---------- Tela: formulário ----------
  if (modo === "form") {
    return (
      <Layout>
        <CabecalhoPagina icone="proposta" titulo={editandoId ? "Editar proposta" : "Nova proposta"} subtitulo="Monte o orçamento e envie para o cliente.">
          <button type="button" className="btn" onClick={() => setModo("lista")}><Icone nome="voltar" tamanho={20} /> Voltar</button>
        </CabecalhoPagina>
        <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

        <form className="card" onSubmit={(e) => salvar(e, "ver")} noValidate>
          <h3 style={{ marginTop: 0 }}>1. Para quem?</h3>
          <div className="form-grid">
            <Campo rotulo="Cliente já cadastrado" dica="Ou escreva o nome ao lado, se for alguém novo.">
              <select className="input" value={clienteId} onChange={(e) => escolherCliente(e.target.value)}>
                <option value="">Outra pessoa (escrever)</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </Campo>
            <Campo rotulo="Nome" obrigatorio erro={tentou && !nome.trim() ? "Escreva o nome." : ""}>
              <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={120} placeholder="Nome do cliente" />
            </Campo>
            <Campo rotulo="WhatsApp do cliente" dica="Para enviar a proposta pelo celular.">
              <input className="input" inputMode="tel" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} placeholder="(61) 99999-9999" />
            </Campo>
            <Campo rotulo="Assunto (opcional)">
              <input className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={150} placeholder="Ex.: Terraplanagem do lote 12" />
            </Campo>
          </div>

          <h3>2. O que está oferecendo?</h3>
          {itens.map((item, idx) => {
            const ruim = tentou && itemInvalido(item);
            return (
              <div key={idx} className={ruim ? "bloco-item bloco-item-erro" : "bloco-item"}>
                <div className="bloco-item-topo">
                  <strong>Item {idx + 1}</strong>
                  {itens.length > 1 && <button type="button" className="btn btn-pequeno" onClick={() => setItens((l) => l.filter((_, i) => i !== idx))}><Icone nome="lixeira" tamanho={18} /> Tirar</button>}
                </div>
                <div className="form-grid">
                  <Campo rotulo="Pegar do catálogo" dica="Preenche o preço sozinho. Pode mudar depois.">
                    <select className="input" value={item.produto_id} onChange={(e) => escolherProduto(idx, e.target.value)}>
                      <option value="">Escrever do meu jeito</option>
                      {produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo="Descrição" obrigatorio erro={ruim && !item.descricao.trim() ? "Escreva o que é." : ""}>
                    <input className="input" value={item.descricao} onChange={(e) => atualizarItem(idx, "descricao", e.target.value)} maxLength={150} placeholder="Ex.: Aterro com caminhão" />
                  </Campo>
                  <Campo rotulo="Quantidade" obrigatorio erro={ruim && !(num(item.quantidade) > 0) ? "Digite a quantidade." : ""}>
                    <input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={item.quantidade} onChange={(e) => atualizarItem(idx, "quantidade", e.target.value)} />
                  </Campo>
                  <Campo rotulo="Medida">
                    <select className="input" value={item.unidade} onChange={(e) => atualizarItem(idx, "unidade", e.target.value)}>
                      {UNIDADES.map((u) => <option key={u.valor} value={u.valor}>{u.nome}</option>)}
                    </select>
                  </Campo>
                  <Campo rotulo={`Preço por ${simboloUnidade(item.unidade)}`} obrigatorio sufixo="R$" erro={ruim && item.preco === "" ? "Digite o preço." : ""}>
                    <input className="input com-sufixo" type="number" inputMode="decimal" min="0" step="0.01" value={item.preco} onChange={(e) => atualizarItem(idx, "preco", e.target.value)} placeholder="0,00" />
                  </Campo>
                  <div className="subtotal-bloco"><span>Subtotal</span><strong>{moeda(subtotal(item))}</strong></div>
                </div>
              </div>
            );
          })}
          <button type="button" className="btn btn-pequeno" onClick={() => setItens([...itens, { ...ITEM_VAZIO }])}><Icone nome="mais" tamanho={18} /> Adicionar outro item</button>

          <h3>3. Prazo e condições</h3>
          <div className="form-grid">
            <Campo rotulo="Proposta vale até">
              <input className="input" type="date" min={hojeISO()} value={validade} onChange={(e) => setValidade(e.target.value)} />
            </Campo>
            <div className="chips" role="group" aria-label="Atalhos de validade" style={{ alignSelf: "end", marginBottom: 20 }}>
              {[7, 15, 30].map((d) => <button key={d} type="button" className="chip" aria-pressed={validade === somarDias(hojeISO(), d)} onClick={() => setValidade(somarDias(hojeISO(), d))}>{d} dias</button>)}
            </div>
          </div>
          <Campo rotulo="Condições de pagamento e entrega">
            <textarea className="input" rows={3} value={condicoes} onChange={(e) => setCondicoes(e.target.value)} />
          </Campo>
          <Campo rotulo="Observações (opcional)">
            <textarea className="input" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: preço válido para entrega em Planaltina" />
          </Campo>

          <div className="total-venda"><span>Total da proposta</span><strong>{moeda(total)}</strong></div>

          <div className="acoes">
            <button type="submit" className="btn btn-primario" disabled={salvando}><Icone nome="check" tamanho={22} /> {salvando ? "Salvando…" : "Salvar e ver proposta"}</button>
            <button type="button" className="btn" disabled={salvando} onClick={(e) => salvar(e, "lista")}>Salvar e voltar</button>
          </div>
        </form>
      </Layout>
    );
  }

  // ---------- Tela: lista ----------
  return (
    <Layout>
      <CabecalhoPagina icone="proposta" titulo="Propostas" subtitulo="Monte orçamentos e envie para o cliente pelo WhatsApp.">
        <button type="button" className="btn btn-primario" onClick={novaProposta}><Icone nome="mais" tamanho={22} /> Nova proposta</button>
      </CabecalhoPagina>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      {propostas === null ? <Carregando texto="Carregando propostas…" /> : propostas.length === 0 ? (
        <div className="card">
          <EstadoVazio icone="proposta" titulo="Nenhuma proposta ainda" texto="Toque em “Nova proposta” para montar o primeiro orçamento e enviar ao cliente.">
            <button type="button" className="btn btn-primario" onClick={novaProposta}><Icone nome="mais" tamanho={22} /> Nova proposta</button>
          </EstadoVazio>
        </div>
      ) : (
        <div className="lista-cartoes">
          {propostas.map((p) => {
            const s = statusProposta(p.status);
            const vencida = p.validade && p.validade < hojeISO() && p.status !== "aceita" && p.status !== "recusada";
            return (
              <div key={p.id} className="cartao-proposta">
                <div className="cartao-proposta-topo">
                  <div>
                    <strong className="cartao-proposta-nome">{p.cliente_nome}</strong>
                    <span className="dica">{p.titulo ? `${p.titulo} · ` : ""}{data(p.criado_em)}</span>
                  </div>
                  <span className={`badge ${s.classe}`}>{s.rotulo}</span>
                </div>
                <div className="cartao-proposta-valor">{moeda(p.valor_total)}</div>
                <div className="dica">{p.itens.map((i) => i.descricao).join(", ")}</div>
                {p.validade && <div className={vencida ? "dica texto-vermelho" : "dica"}>{vencida ? "Venceu em " : "Válida até "}{dataSimples(p.validade)}</div>}
                <div className="acoes">
                  <button type="button" className="btn btn-pequeno btn-primario" onClick={() => { setAtual(p); setModo("ver"); window.scrollTo({ top: 0 }); }}><Icone nome="olho" tamanho={18} /> Abrir</button>
                  <button type="button" className="btn btn-pequeno btn-whatsapp" onClick={() => enviarWhatsApp(p)}><Icone nome="whatsapp" tamanho={20} /> Enviar</button>
                  <button type="button" className="btn btn-pequeno" onClick={() => editar(p)}><Icone nome="editar" tamanho={18} /> Editar</button>
                  <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setExcluir(p)}><Icone nome="lixeira" tamanho={18} /> Apagar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Confirmar
        aberto={!!excluir}
        perigo
        titulo="Apagar esta proposta?"
        texto={excluir ? `Proposta para ${excluir.cliente_nome} (${moeda(excluir.valor_total)}). Não dá para desfazer.` : ""}
        rotuloConfirmar="Sim, apagar"
        onConfirmar={confirmarExcluir}
        onCancelar={() => setExcluir(null)}
      />
    </Layout>
  );
}
