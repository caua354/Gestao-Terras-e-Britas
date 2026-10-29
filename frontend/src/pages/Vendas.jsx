import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import BotaoCancelarVenda from "../components/BotaoCancelarVenda";
import Icone from "../components/Icone";
import { Link } from "react-router-dom";
import { listarVendas, criarVenda } from "../services/vendas";
import { listarClientes } from "../services/clientes";
import { listarProdutos } from "../services/produtos";
import { moeda, data, hojeISO, somarDias, tipoInfo, unidadeInfo, simboloUnidade, quantidadeComUnidade, precoPorUnidade, statusVenda, TIPOS } from "../utils/formatar";

const ITEM_VAZIO = { produto_id: "", quantidade: "1" };
const num = (v) => Number(String(v).replace(",", "."));

export default function Vendas() {
  const [vendas, setVendas] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [tentou, setTentou] = useState(false);

  const [clienteId, setClienteId] = useState("");
  const [tipo, setTipo] = useState("a_vista");
  const [vencimento, setVencimento] = useState("");
  const [itens, setItens] = useState([{ ...ITEM_VAZIO }]);
  const [local, setLocal] = useState("");
  const [obs, setObs] = useState("");

  async function carregar() {
    try {
      const [v, c, p] = await Promise.all([listarVendas(), listarClientes(), listarProdutos()]);
      setVendas(v); setClientes(c); setProdutos(p);
    } catch (err) { setErro(err.message); }
    finally { setCarregando(false); }
  }
  useEffect(() => { carregar(); }, []);

  const ativos = produtos.filter((p) => p.ativo);
  const achar = (id) => produtos.find((p) => p.id === Number(id));

  // Quanto de cada item já está nas linhas (a mesma coisa pode aparecer em duas linhas)
  const somaPorProduto = useMemo(() => {
    const m = {};
    itens.forEach((i) => { if (i.produto_id) m[i.produto_id] = (m[i.produto_id] || 0) + (num(i.quantidade) || 0); });
    return m;
  }, [itens]);

  function erroLinha(item) {
    if (!item.produto_id) return "Escolha o item.";
    const p = achar(item.produto_id);
    const q = num(item.quantidade);
    if (!(q > 0)) return "A quantidade precisa ser maior que zero.";
    if (p && unidadeInfo(p.unidade).inteira && !Number.isInteger(q)) return `Em ${unidadeInfo(p.unidade).plural}, use número inteiro.`;
    if (p && p.controla_estoque && somaPorProduto[item.produto_id] > Number(p.quantidade_estoque)) return `Só tem ${quantidadeComUnidade(p.quantidade_estoque, p.unidade)} em estoque.`;
    return "";
  }

  const total = itens.reduce((t, i) => { const p = achar(i.produto_id); return p ? t + Number(p.preco) * (num(i.quantidade) || 0) : t; }, 0);
  const semPreco = itens.some((i) => { const p = achar(i.produto_id); return p && Number(p.preco) === 0; });

  const atualizarItem = (idx, campo, valor) => setItens((l) => l.map((x, i) => (i === idx ? { ...x, [campo]: valor } : x)));
  const removerLinha = (idx) => setItens((l) => l.filter((_, i) => i !== idx));

  function limpar() {
    setClienteId(""); setTipo("a_vista"); setVencimento(""); setItens([{ ...ITEM_VAZIO }]); setLocal(""); setObs(""); setTentou(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!clienteId) { setErro("Escolha o cliente."); return; }
    if (itens.some((i) => erroLinha(i))) { setErro("Confira os itens marcados em vermelho."); return; }
    if (semPreco) { setErro("Tem item “sob consulta” (preço 0). Ajuste o preço em Materiais e serviços antes de vender."); return; }
    setEnviando(true);
    try {
      await criarVenda({
        cliente_id: Number(clienteId),
        tipo,
        data_vencimento: tipo === "fiado" && vencimento ? vencimento : undefined,
        local_entrega: local.trim() || undefined,
        observacao: obs.trim() || undefined,
        itens: itens.map((i) => ({ produto_id: Number(i.produto_id), quantidade: num(i.quantidade) }))
      });
      setSucesso(`Venda de ${moeda(total)} registrada com sucesso.`);
      limpar();
      await carregar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  const grupos = TIPOS.map((t) => ({ ...t, lista: ativos.filter((p) => p.tipo === t.valor && (!p.controla_estoque || Number(p.quantidade_estoque) > 0)) })).filter((g) => g.lista.length);

  return (
    <Layout>
      <CabecalhoPagina icone="vendas" titulo="Nova venda" subtitulo="Registre materiais, serviços ou locação de máquinas em poucos passos." />

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      {carregando ? <Carregando texto="Carregando…" /> : (clientes.length === 0 || ativos.length === 0) ? (
        <div className="card">
          <EstadoVazio icone="info" titulo="Falta cadastrar algo antes de vender" texto={clientes.length === 0 ? "Cadastre pelo menos um cliente." : "Cadastre pelo menos um material, serviço ou máquina."}>
            <Link to={clientes.length === 0 ? "/clientes" : "/produtos"} className="btn btn-primario">{clientes.length === 0 ? "Ir para Clientes" : "Ir para Materiais e serviços"}</Link>
          </EstadoVazio>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="card" noValidate>
          <h3 style={{ marginTop: 0 }}>1. Para quem?</h3>
          <Campo rotulo="Cliente" obrigatorio erro={tentou && !clienteId ? "Escolha o cliente." : ""}>
            <select className="input" value={clienteId} onChange={(e) => setClienteId(e.target.value)} aria-invalid={tentou && !clienteId}>
              <option value="">Selecione…</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Campo>

          <h3>2. Como vai pagar?</h3>
          <div className="seletor-tipo" role="radiogroup" aria-label="Forma de pagamento da venda">
            <button type="button" role="radio" aria-checked={tipo === "a_vista"} className="opcao-tipo" onClick={() => setTipo("a_vista")}>
              <Icone nome="dinheiro" tamanho={34} /><strong>À vista</strong><span>Paga na hora.</span>
            </button>
            <button type="button" role="radio" aria-checked={tipo === "fiado"} className="opcao-tipo" onClick={() => setTipo("fiado")}>
              <Icone nome="calendario" tamanho={34} /><strong>A prazo</strong><span>Fica anotado e o cliente paga depois.</span>
            </button>
          </div>
          {tipo === "fiado" && (
            <div className="form-grid" style={{ marginTop: 16 }}>
              <Campo rotulo="Vencimento" dica="Opcional. Até quando o cliente combinou de pagar.">
                <input className="input" type="date" min={hojeISO()} value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
              </Campo>
              <div className="chips" role="group" aria-label="Atalhos de vencimento" style={{ alignSelf: "end" }}>
                {[7, 15, 30].map((d) => <button key={d} type="button" className="chip" aria-pressed={vencimento === somarDias(hojeISO(), d)} onClick={() => setVencimento(somarDias(hojeISO(), d))}>{d} dias</button>)}
              </div>
            </div>
          )}

          <h3>3. O que está vendendo?</h3>
          {itens.map((item, idx) => {
            const p = achar(item.produto_id);
            const e = tentou ? erroLinha(item) : "";
            return (
              <div key={idx} className="linha-item">
                <Campo rotulo={idx === 0 ? "Item" : `Item ${idx + 1}`} erro={e && !item.produto_id ? e : ""} dica={p ? (p.controla_estoque ? `Disponível: ${quantidadeComUnidade(p.quantidade_estoque, p.unidade)} · ${precoPorUnidade(p.preco, p.unidade)}` : precoPorUnidade(p.preco, p.unidade)) : ""}>
                  <select className="input" value={item.produto_id} onChange={(ev) => atualizarItem(idx, "produto_id", ev.target.value)} aria-invalid={!!e && !item.produto_id}>
                    <option value="">Selecione…</option>
                    {grupos.map((g) => (
                      <optgroup key={g.valor} label={g.plural}>
                        {g.lista.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </Campo>
                <Campo rotulo="Quantidade" sufixo={p ? simboloUnidade(p.unidade) : ""} erro={e && item.produto_id ? e : ""}>
                  <input className="input com-sufixo" type="number" inputMode="decimal" min="0" step={p && unidadeInfo(p.unidade).inteira ? "1" : "0.01"} value={item.quantidade} onChange={(ev) => atualizarItem(idx, "quantidade", ev.target.value)} aria-invalid={!!e && !!item.produto_id} />
                </Campo>
                <div className="linha-item-fim">
                  <strong>{p ? moeda(Number(p.preco) * (num(item.quantidade) || 0)) : "—"}</strong>
                  {itens.length > 1 && <button type="button" className="btn btn-pequeno" onClick={() => removerLinha(idx)} aria-label={`Remover item ${idx + 1}`}><Icone nome="lixeira" tamanho={18} /> Remover</button>}
                </div>
              </div>
            );
          })}
          <button type="button" className="btn btn-pequeno" onClick={() => setItens([...itens, { ...ITEM_VAZIO }])}><Icone nome="mais" tamanho={18} /> Adicionar outro item</button>

          <h3>4. Entrega (opcional)</h3>
          <div className="form-grid">
            <Campo rotulo="Local de entrega ou obra"><input className="input" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Ex.: Chácara 12, Vale do Amanhecer" /></Campo>
            <Campo rotulo="Observação"><input className="input" value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Ex.: entregar pela manhã" /></Campo>
          </div>

          <div className="total-venda">
            <span>Total da venda</span>
            <strong>{moeda(total)}</strong>
          </div>
          {semPreco && <Mensagem tipo="aviso">Há item “sob consulta” (preço 0). Defina o preço antes de vender.</Mensagem>}

          <div className="acoes">
            <button type="submit" className="btn btn-primario" disabled={enviando}><Icone nome="check" tamanho={22} /> {enviando ? "Registrando…" : "Registrar venda"}</button>
            <button type="button" className="btn" onClick={limpar}>Limpar</button>
          </div>
        </form>
      )}

      <div className="card">
        <div className="card-cabecalho">
          <h2>Últimas vendas</h2>
          <Link to="/historico" className="btn btn-pequeno">Ver histórico completo</Link>
        </div>
        {vendas.length === 0 ? <p className="vazio">Nenhuma venda registrada ainda.</p> : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead><tr><th>Data</th><th>Cliente</th><th>Itens</th><th>Pagamento</th><th className="num">Total</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {vendas.slice(0, 10).map((v) => {
                  const s = statusVenda(v.status);
                  return (
                    <tr key={v.id} className={v.status === "cancelado" ? "linha-inativa" : ""}>
                      <td>{data(v.data_venda)}</td>
                      <td>{v.cliente_nome}</td>
                      <td>{v.itens.map((i, k) => <div key={k}>{quantidadeComUnidade(i.quantidade, i.unidade)} de {i.produto_nome}</div>)}</td>
                      <td>{v.tipo === "a_vista" ? "À vista" : "A prazo"}</td>
                      <td className="num">{moeda(v.valor_total)}</td>
                      <td><span className={`badge ${s.classe}`}>{v.tipo === "a_vista" && v.status !== "cancelado" ? "Pago" : s.rotulo}</span></td>
                      <td><BotaoCancelarVenda venda={v} onFeito={(m) => { setSucesso(m); carregar(); }} onErro={setErro} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
}
