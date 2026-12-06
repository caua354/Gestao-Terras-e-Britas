import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import Icone from "../components/Icone";
import { empresa } from "../empresa";
import { listarPropostas, criarProposta, atualizarProposta, mudarStatusProposta, excluirProposta } from "../services/propostas";
import { listarClientes } from "../services/clientes";
import { listarProdutos } from "../services/produtos";
import { moeda, data, dataSimples, hojeISO, somarDias, mascaraTelefone, mascaraCpfCnpj, linkConversaWhatsApp, statusProposta, STATUS_PROPOSTA, UNIDADES, quantidadeComUnidade } from "../utils/formatar";
import { baixarPdfProposta, compartilharPdfProposta, imprimirPdfProposta } from "../utils/propostaPdf";

const num = (v) => Number(String(v).replace(",", "."));
const ITEM_VAZIO = { produto_id: "", descricao: "", quantidade: "", unidade: "un", preco: "" };
const itemEmBranco = (i) => !i.descricao.trim() && !i.quantidade && !i.preco;
const subtotal = (i) => Math.round((num(i.quantidade) || 0) * (num(i.preco) || 0) * 100) / 100;
const numeroProposta = (p) => `${String(p.id).padStart(3, "0")}/${new Date(p.criado_em).getFullYear()}`;

function Cabecalho() {
  return (
    <header className="proposta-doc-topo">
      <img className="proposta-logo" src={empresa.logo} alt={empresa.nomeCompleto} />
      <div className="proposta-doc-contato">
        <strong>{empresa.razaoSocial}</strong>
        <div>CNPJ: {empresa.cnpj} · Tel.: {empresa.telefone}</div>
        <div>{empresa.endereco}</div>
      </div>
    </header>
  );
}

function Assinaturas({ nome, documento }) {
  return (
    <div className="proposta-assinaturas">
      <div className="proposta-assinatura">
        <div className="proposta-assinatura-linha" />
        <strong>CONTRATADA</strong>
        <span>{empresa.razaoSocial}</span>
        <span>CNPJ {empresa.cnpj}</span>
      </div>
      <div className="proposta-assinatura">
        <div className="proposta-assinatura-linha" />
        <strong>CONTRATANTE</strong>
        <span>{nome || "Nome do cliente ou da empresa"}</span>
        <span>{documento ? `CPF/CNPJ ${documento}` : "CPF ou CNPJ"}</span>
      </div>
    </div>
  );
}

export default function Propostas() {
  const [propostas, setPropostas] = useState(null);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [modo, setModo] = useState("lista"); // lista | form | ver
  const [atual, setAtual] = useState(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [conversa, setConversa] = useState("");
  const [gerando, setGerando] = useState(false);
  const [excluir, setExcluir] = useState(null);

  // modelo (formulário em branco)
  const [editandoId, setEditandoId] = useState(null);
  const [titulo, setTitulo] = useState("");
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [localObra, setLocalObra] = useState("");
  const [validade, setValidade] = useState("");
  const [objeto, setObjeto] = useState("");
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);
  const [condicoes, setCondicoes] = useState("");
  const [gerais, setGerais] = useState("");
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

  // Cada "Nova proposta" abre o modelo totalmente em branco
  function novaProposta() {
    setEditandoId(null); setTitulo(""); setNome(""); setDocumento(""); setTelefone(""); setLocalObra(""); setValidade("");
    setObjeto(""); setItens([{ ...ITEM_VAZIO }]); setCondicoes(""); setGerais(""); setObs(""); setTentou(false);
    setErro(""); setSucesso(""); setModo("form"); window.scrollTo({ top: 0 });
  }

  function editar(p) {
    setEditandoId(p.id); setTitulo(p.titulo || ""); setNome(p.cliente_nome); setDocumento(mascaraCpfCnpj(p.cliente_documento || ""));
    setTelefone(mascaraTelefone(p.cliente_telefone || "")); setLocalObra(p.local_obra || ""); setValidade(p.validade || "");
    setObjeto(p.objeto || ""); setCondicoes(p.condicoes || ""); setGerais(p.condicoes_gerais || ""); setObs(p.observacao || "");
    setItens(p.itens.map((i) => ({ produto_id: i.produto_id ? String(i.produto_id) : "", descricao: i.descricao, quantidade: String(i.quantidade), unidade: i.unidade, preco: String(i.preco_unitario) })));
    setTentou(false); setErro(""); setSucesso(""); setModo("form"); window.scrollTo({ top: 0 });
  }

  // Ao escolher um cliente já cadastrado, preenche os dados dele
  function mudarNome(valor) {
    setNome(valor);
    const c = clientes.find((x) => x.nome.toLowerCase() === valor.trim().toLowerCase());
    if (c) {
      setTelefone(mascaraTelefone(c.telefone || ""));
      if (c.cpf_cnpj) setDocumento(mascaraCpfCnpj(c.cpf_cnpj));
    }
  }

  // Ao escolher um item do catálogo, preenche medida e preço
  function mudarDescricao(idx, valor) {
    const p = produtos.find((x) => x.nome.toLowerCase() === valor.trim().toLowerCase());
    setItens((l) => l.map((x, i) => {
      if (i !== idx) return x;
      if (!p) return { ...x, descricao: valor, produto_id: "" };
      return { ...x, descricao: valor, produto_id: String(p.id), unidade: p.unidade, preco: x.preco === "" && Number(p.preco) > 0 ? String(p.preco) : x.preco };
    }));
  }
  const atualizarItem = (idx, campo, valor) => setItens((l) => l.map((x, i) => (i === idx ? { ...x, [campo]: valor } : x)));

  const itensPreenchidos = itens.filter((i) => !itemEmBranco(i));
  const total = itensPreenchidos.reduce((t, i) => t + subtotal(i), 0);
  const itemInvalido = (i) => !i.descricao.trim() || !(num(i.quantidade) > 0) || i.preco === "" || !(num(i.preco) >= 0);

  async function salvar(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!nome.trim()) { setErro("Escreva o nome do cliente."); return; }
    if (itensPreenchidos.length === 0) { setErro("Preencha pelo menos um item da proposta."); return; }
    if (itensPreenchidos.some(itemInvalido)) { setErro("Confira os itens marcados em vermelho: descrição, quantidade e valor."); return; }
    const docDigitos = documento.replace(/\D/g, "");
    if (docDigitos && docDigitos.length !== 11 && docDigitos.length !== 14) { setErro("CPF tem 11 números e CNPJ tem 14."); return; }
    const cli = clientes.find((c) => c.nome.toLowerCase() === nome.trim().toLowerCase());
    const corpo = {
      cliente_id: cli ? cli.id : undefined,
      cliente_nome: nome.trim(),
      cliente_documento: docDigitos || undefined,
      cliente_telefone: telefone || undefined,
      local_obra: localObra.trim() || undefined,
      titulo: titulo.trim() || undefined,
      objeto: objeto.trim() || undefined,
      itens: itensPreenchidos.map((i) => ({ produto_id: i.produto_id ? Number(i.produto_id) : undefined, descricao: i.descricao.trim(), quantidade: num(i.quantidade), unidade: i.unidade, preco_unitario: num(i.preco) })),
      validade: validade || undefined,
      condicoes: condicoes.trim() || undefined,
      condicoes_gerais: gerais.trim() || undefined,
      observacao: obs.trim() || undefined,
      status: editandoId ? (propostas.find((p) => p.id === editandoId)?.status || "rascunho") : "rascunho"
    };
    setSalvando(true);
    try {
      const salva = editandoId ? await atualizarProposta(editandoId, corpo) : await criarProposta(corpo);
      await carregar();
      setSucesso(`Proposta nº ${numeroProposta(salva)} salva. Toque em “Abrir” para ver ou em “Compartilhar” para mandar o PDF.`);
      setModo("lista"); window.scrollTo({ top: 0 });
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

  async function compartilhar(p) {
    setErro(""); setSucesso(""); setConversa("");
    setGerando(true);
    try {
      const r = await compartilharPdfProposta(p);
      if (r === "baixado") {
        setSucesso("O PDF foi baixado no seu aparelho. Anexe o arquivo na conversa do WhatsApp (clipe → Documento).");
        if (p.cliente_telefone) setConversa(linkConversaWhatsApp(p.cliente_telefone));
      }
    } catch (err) { setErro("Não foi possível gerar o PDF. Tente de novo."); }
    finally { setGerando(false); }
  }

  async function baixar(p) {
    setErro(""); setSucesso(""); setConversa("");
    setGerando(true);
    try { await baixarPdfProposta(p); }
    catch (err) { setErro("Não foi possível gerar o PDF. Tente de novo."); }
    finally { setGerando(false); }
  }

  async function imprimir(p) {
    setErro(""); setSucesso(""); setConversa("");
    setGerando(true);
    try { await imprimirPdfProposta(p); }
    catch (err) { setErro("Não foi possível gerar o PDF para imprimir. Tente de novo."); }
    finally { setGerando(false); }
  }

  async function confirmarExcluir() {
    const p = excluir; setExcluir(null);
    try { await excluirProposta(p.id); setSucesso("Proposta apagada."); if (modo === "ver") setModo("lista"); carregar(); }
    catch (err) { setErro(err.message); }
  }

  // ---------- Ver / imprimir ----------
  if (modo === "ver" && atual) {
    const p = atual;
    const s = statusProposta(p.status);
    return (
      <Layout>
        <div className="nao-imprimir">
          <CabecalhoPagina icone="proposta" titulo={`Proposta nº ${numeroProposta(p)}`} subtitulo="Confira, envie ao cliente ou imprima para assinar.">
            <button type="button" className="btn" onClick={() => setModo("lista")}><Icone nome="voltar" tamanho={20} /> Voltar</button>
          </CabecalhoPagina>
          <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
          {conversa && <p><a className="btn btn-whatsapp" href={conversa} target="_blank" rel="noopener noreferrer"><Icone nome="whatsapp" tamanho={22} /> Abrir conversa com o cliente</a></p>}
          <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>
          <div className="card acoes-proposta">
            <button type="button" className="btn btn-whatsapp" disabled={gerando} onClick={() => compartilhar(p)}><Icone nome="whatsapp" tamanho={24} /> {gerando ? "Gerando PDF…" : "Compartilhar PDF"}</button>
            <button type="button" className="btn btn-primario" disabled={gerando} onClick={() => baixar(p)}><Icone nome="imprimir" tamanho={22} /> Baixar PDF</button>
            <button type="button" className="btn" disabled={gerando} onClick={() => imprimir(p)}>Imprimir</button>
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
          <Cabecalho />
          <h2 className="proposta-doc-titulo">{(p.titulo || "Proposta comercial").toUpperCase()}</h2>
          <p className="proposta-doc-numero">Proposta nº {numeroProposta(p)}</p>
          <dl className="proposta-doc-dados">
            <div><dt>Cliente</dt><dd>{p.cliente_nome}</dd></div>
            {p.cliente_documento && <div><dt>CPF/CNPJ</dt><dd>{mascaraCpfCnpj(p.cliente_documento)}</dd></div>}
            {p.cliente_telefone && <div><dt>WhatsApp</dt><dd>{mascaraTelefone(p.cliente_telefone)}</dd></div>}
            {p.local_obra && <div><dt>Local da obra</dt><dd>{p.local_obra}</dd></div>}
            <div><dt>Data</dt><dd>{data(p.criado_em)}</dd></div>
            {p.validade && <div><dt>Válida até</dt><dd>{dataSimples(p.validade)}</dd></div>}
          </dl>
          {p.objeto && <><h3>1. Objeto</h3><p className="proposta-doc-texto">{p.objeto}</p></>}
          <h3>{p.objeto ? "2" : "1"}. Equipamentos, serviços e valores</h3>
          <div className="tabela-wrap">
          <table className="tabela proposta-doc-tabela">
            <thead><tr><th>Descrição</th><th className="num">Quantidade</th><th className="num">Valor unitário</th><th className="num">Valor total</th></tr></thead>
            <tbody>
              {p.itens.map((i, k) => (
                <tr key={k}><td>{i.descricao}</td><td className="num">{quantidadeComUnidade(i.quantidade, i.unidade)}</td><td className="num">{moeda(i.preco_unitario)}</td><td className="num">{moeda(i.quantidade * i.preco_unitario)}</td></tr>
              ))}
            </tbody>
            <tfoot><tr><th colSpan={3}>VALOR TOTAL</th><th className="num">{moeda(p.valor_total)}</th></tr></tfoot>
          </table>
          </div>
          {(() => {
            let n = p.objeto ? 3 : 2;
            return (
              <>
                {p.condicoes && <><h3>{n++}. Condições de pagamento</h3><p className="proposta-doc-texto">{p.condicoes}</p></>}
                {p.condicoes_gerais && <><h3>{n++}. Condições gerais</h3><p className="proposta-doc-texto">{p.condicoes_gerais}</p></>}
                {p.observacao && <><h3>{n++}. Observações</h3><p className="proposta-doc-texto">{p.observacao}</p></>}
              </>
            );
          })()}
          <Assinaturas nome={p.cliente_nome} documento={p.cliente_documento ? mascaraCpfCnpj(p.cliente_documento) : ""} />
          <footer className="proposta-doc-rodape">{empresa.razaoSocial} · CNPJ {empresa.cnpj} · {empresa.telefone}</footer>
        </article>
      </Layout>
    );
  }

  // ---------- Modelo em branco (preencher) ----------
  if (modo === "form") {
    const erroItem = (i) => tentou && !itemEmBranco(i) && itemInvalido(i);
    return (
      <Layout>
        <CabecalhoPagina icone="proposta" titulo={editandoId ? "Editar proposta" : "Nova proposta"} subtitulo="Preencha o modelo abaixo. Só o nome do cliente e os itens são obrigatórios.">
          <button type="button" className="btn" onClick={() => setModo("lista")}><Icone nome="voltar" tamanho={20} /> Voltar</button>
        </CabecalhoPagina>
        <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

        <form className="proposta-doc proposta-edicao" onSubmit={salvar} noValidate>
          <Cabecalho />

          <input className="proposta-titulo-input" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={150} placeholder="TÍTULO DA PROPOSTA (ex.: Proposta comercial de locação)" aria-label="Título da proposta" />
          <p className="proposta-doc-numero">{editandoId ? `Proposta nº ${numeroProposta(propostas.find((x) => x.id === editandoId))}` : "Proposta nº (o número é criado ao salvar)"}</p>

          <div className="proposta-campos">
            <label className="proposta-campo">
              <span>Cliente *</span>
              <input className={tentou && !nome.trim() ? "input input-erro" : "input"} value={nome} onChange={(e) => mudarNome(e.target.value)} list="lista-clientes" maxLength={120} placeholder="Nome do cliente ou da empresa" />
              <datalist id="lista-clientes">{clientes.map((c) => <option key={c.id} value={c.nome} />)}</datalist>
            </label>
            <label className="proposta-campo">
              <span>CPF ou CNPJ</span>
              <input className="input" inputMode="numeric" value={documento} onChange={(e) => setDocumento(mascaraCpfCnpj(e.target.value))} placeholder="Somente números" />
            </label>
            <label className="proposta-campo">
              <span>WhatsApp do cliente</span>
              <input className="input" inputMode="tel" value={telefone} onChange={(e) => setTelefone(mascaraTelefone(e.target.value))} placeholder="(61) 99999-9999" />
            </label>
            <label className="proposta-campo">
              <span>Local da obra</span>
              <input className="input" value={localObra} onChange={(e) => setLocalObra(e.target.value)} maxLength={200} placeholder="Endereço ou região" />
            </label>
            <div className="proposta-campo">
              <span>Proposta válida até</span>
              <input className="input" type="date" min={hojeISO()} value={validade} onChange={(e) => setValidade(e.target.value)} aria-label="Validade da proposta" />
              <div className="chips" role="group" aria-label="Atalhos de validade">
                {[7, 15, 30].map((d) => <button key={d} type="button" className="chip" aria-pressed={validade === somarDias(hojeISO(), d)} onClick={() => setValidade(somarDias(hojeISO(), d))}>{d} dias</button>)}
              </div>
            </div>
          </div>

          <h3>1. Objeto</h3>
          <textarea className="input" rows={2} value={objeto} onChange={(e) => setObjeto(e.target.value)} placeholder="O que está sendo contratado. Ex.: locação de equipamentos para terraplanagem" />

          <h3>2. Equipamentos, serviços e valores</h3>
          <div className="tabela-wrap">
            <table className="tabela proposta-tabela-edicao">
              <thead><tr><th>Descrição</th><th>Quantidade</th><th>Medida</th><th>Valor unitário (R$)</th><th className="num">Valor total</th><th><span className="so-leitor">Tirar</span></th></tr></thead>
              <tbody>
                {itens.map((item, idx) => (
                  <tr key={idx} className={erroItem(item) ? "linha-erro" : ""}>
                    <td><input className="input" value={item.descricao} onChange={(e) => mudarDescricao(idx, e.target.value)} list="lista-produtos" maxLength={150} placeholder="Ex.: Escavadeira hidráulica" aria-label={`Descrição do item ${idx + 1}`} /></td>
                    <td><input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={item.quantidade} onChange={(e) => atualizarItem(idx, "quantidade", e.target.value)} placeholder="0" aria-label={`Quantidade do item ${idx + 1}`} /></td>
                    <td>
                      <select className="input" value={item.unidade} onChange={(e) => atualizarItem(idx, "unidade", e.target.value)} aria-label={`Medida do item ${idx + 1}`}>
                        {UNIDADES.map((u) => <option key={u.valor} value={u.valor}>{u.nome}</option>)}
                      </select>
                    </td>
                    <td><input className="input" type="number" inputMode="decimal" min="0" step="0.01" value={item.preco} onChange={(e) => atualizarItem(idx, "preco", e.target.value)} placeholder="0,00" aria-label={`Valor unitário do item ${idx + 1}`} /></td>
                    <td className="num"><strong>{moeda(subtotal(item))}</strong></td>
                    <td>{itens.length > 1 && <button type="button" className="btn btn-pequeno" onClick={() => setItens((l) => l.filter((_, i) => i !== idx))} aria-label={`Tirar item ${idx + 1}`}><Icone nome="lixeira" tamanho={18} /></button>}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><th colSpan={4}>VALOR TOTAL</th><th className="num">{moeda(total)}</th><th /></tr></tfoot>
            </table>
          </div>
          <datalist id="lista-produtos">{produtos.map((p) => <option key={p.id} value={p.nome} />)}</datalist>
          <button type="button" className="btn btn-pequeno" onClick={() => setItens([...itens, { ...ITEM_VAZIO }])}><Icone nome="mais" tamanho={18} /> Adicionar outra linha</button>

          <h3>3. Condições de pagamento</h3>
          <textarea className="input" rows={3} value={condicoes} onChange={(e) => setCondicoes(e.target.value)} placeholder="Ex.: 50% na assinatura do contrato e 50% no término dos serviços" />

          <h3>4. Condições gerais</h3>
          <textarea className="input" rows={3} value={gerais} onChange={(e) => setGerais(e.target.value)} placeholder="Ex.: operador e combustível por conta da contratada, prazo de início, paralisações por chuva…" />

          <h3>5. Observações <small>(opcional)</small></h3>
          <textarea className="input" rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />

          <Assinaturas nome={nome.trim()} documento={documento} />

          <div className="acoes nao-imprimir" style={{ marginTop: 24 }}>
            <button type="submit" className="btn btn-primario" disabled={salvando}><Icone nome="check" tamanho={22} /> {salvando ? "Salvando…" : "Salvar proposta"}</button>
            <button type="button" className="btn" onClick={() => setModo("lista")}>Cancelar</button>
          </div>
        </form>
      </Layout>
    );
  }

  // ---------- Lista ----------
  return (
    <Layout>
      <CabecalhoPagina icone="proposta" titulo="Propostas" subtitulo="Escreva a proposta, salve e envie para o cliente assinar.">
        <button type="button" className="btn btn-primario" onClick={novaProposta}><Icone nome="mais" tamanho={22} /> Nova proposta</button>
      </CabecalhoPagina>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      {propostas === null ? <Carregando texto="Carregando propostas…" /> : propostas.length === 0 ? (
        <div className="card">
          <EstadoVazio icone="proposta" titulo="Nenhuma proposta ainda" texto="Toque em “Nova proposta” para abrir o modelo em branco, preencher e salvar.">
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
                    <span className="dica">Nº {numeroProposta(p)} · {data(p.criado_em)}</span>
                  </div>
                  <span className={`badge ${s.classe}`}>{s.rotulo}</span>
                </div>
                <div className="cartao-proposta-valor">{moeda(p.valor_total)}</div>
                <div className="dica">{p.titulo ? `${p.titulo} — ` : ""}{p.itens.map((i) => i.descricao).join(", ")}</div>
                {p.validade && <div className={vencida ? "dica texto-vermelho" : "dica"}>{vencida ? "Venceu em " : "Válida até "}{dataSimples(p.validade)}</div>}
                <div className="acoes">
                  <button type="button" className="btn btn-pequeno btn-primario" onClick={() => { setAtual(p); setModo("ver"); window.scrollTo({ top: 0 }); }}><Icone nome="olho" tamanho={18} /> Abrir</button>
                  <button type="button" className="btn btn-pequeno btn-whatsapp" disabled={gerando} onClick={() => compartilhar(p)}><Icone nome="whatsapp" tamanho={20} /> Compartilhar</button>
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
