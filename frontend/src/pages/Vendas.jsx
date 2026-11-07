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
import { moeda, data, dataSimples, hojeISO, somarDias, unidadeInfo, simboloUnidade, quantidadeComUnidade, precoPorUnidade, statusVenda, TIPOS, FORMAS_PAGAMENTO } from "../utils/formatar";

const ITEM_VAZIO = { produto_id: "", quantidade: "1", de_obra: false };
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
  const [modoPag, setModoPag] = useState("a_vista"); // a_vista | a_prazo | combinado
  const [vencimento, setVencimento] = useState("");
  const [entradaValor, setEntradaValor] = useState("");
  const [entradaForma, setEntradaForma] = useState("dinheiro");
  const [qtdParcelas, setQtdParcelas] = useState(2);
  const [primeiraParcela, setPrimeiraParcela] = useState(somarDias(hojeISO(), 30));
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
    itens.forEach((i) => { if (i.produto_id && !i.de_obra) m[i.produto_id] = (m[i.produto_id] || 0) + (num(i.quantidade) || 0); });
    return m;
  }, [itens]);

  function erroLinha(item) {
    if (!item.produto_id) return "Escolha o item.";
    const p = achar(item.produto_id);
    const q = num(item.quantidade);
    if (!(q > 0)) return "A quantidade precisa ser maior que zero.";
    if (p && unidadeInfo(p.unidade).inteira && !Number.isInteger(q)) return `Em ${unidadeInfo(p.unidade).plural}, use número inteiro.`;
    if (p && p.controla_estoque && !item.de_obra && somaPorProduto[item.produto_id] > Number(p.quantidade_estoque)) return `Só tem ${quantidadeComUnidade(p.quantidade_estoque, p.unidade)} em estoque.`;
    return "";
  }

  const total = itens.reduce((t, i) => { const p = achar(i.produto_id); return p ? t + Number(p.preco) * (num(i.quantidade) || 0) : t; }, 0);
  const semPreco = itens.some((i) => { const p = achar(i.produto_id); return p && Number(p.preco) === 0; });

  // Pagamento combinado: quanto entra agora e como o resto é dividido (mesma conta do servidor)
  const valorEntrada = num(entradaValor) || 0;
  const restante = Math.round((total - valorEntrada) * 100) / 100;
  const cronograma = useMemo(() => {
    if (modoPag !== "combinado" || !(restante > 0) || !primeiraParcela) return [];
    const base = Math.floor((restante / qtdParcelas) * 100) / 100;
    let acum = 0;
    return Array.from({ length: qtdParcelas }, (_, k) => {
      const valor = k === qtdParcelas - 1 ? Math.round((restante - acum) * 100) / 100 : base;
      acum = Math.round((acum + valor) * 100) / 100;
      return { numero: k + 1, valor, vencimento: somarDias(primeiraParcela, k * 30) };
    });
  }, [modoPag, restante, qtdParcelas, primeiraParcela]);

  const atualizarItem = (idx, campo, valor) => setItens((l) => l.map((x, i) => (i === idx ? { ...x, [campo]: valor } : x)));
  const removerLinha = (idx) => setItens((l) => l.filter((_, i) => i !== idx));

  function limpar() {
    setClienteId(""); setModoPag("a_vista"); setVencimento(""); setEntradaValor(""); setEntradaForma("dinheiro"); setQtdParcelas(2); setPrimeiraParcela(somarDias(hojeISO(), 30)); setItens([{ ...ITEM_VAZIO }]); setLocal(""); setObs(""); setTentou(false);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!clienteId) { setErro("Escolha o cliente."); return; }
    if (itens.some((i) => erroLinha(i))) { setErro("Confira os itens marcados em vermelho."); return; }
    if (semPreco) { setErro("Tem item “sob consulta” (preço 0). Ajuste o preço em Materiais e serviços antes de vender."); return; }
    if (modoPag === "combinado") {
      if (!(valorEntrada > 0)) { setErro("Digite quanto o cliente paga agora."); return; }
      if (valorEntrada >= total) { setErro("A entrada precisa ser menor que o total. Para pagar tudo agora, escolha “À vista”."); return; }
      if (!primeiraParcela) { setErro("Escolha a data da primeira parcela."); return; }
    }
    setEnviando(true);
    try {
      await criarVenda({
        cliente_id: Number(clienteId),
        tipo: modoPag === "a_vista" ? "a_vista" : "fiado",
        data_vencimento: modoPag === "a_prazo" && vencimento ? vencimento : undefined,
        entrada: modoPag === "combinado" ? { valor: valorEntrada, forma_pagamento: entradaForma } : undefined,
        parcelas: modoPag === "combinado" ? { quantidade: qtdParcelas, primeiro_vencimento: primeiraParcela, intervalo_dias: 30 } : undefined,
        local_entrega: local.trim() || undefined,
        observacao: obs.trim() || undefined,
        itens: itens.map((i) => ({ produto_id: Number(i.produto_id), quantidade: num(i.quantidade), de_obra: !!i.de_obra }))
      });
      setSucesso(`Venda de ${moeda(total)} registrada com sucesso.`);
      limpar();
      await carregar();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  const grupos = TIPOS.map((t) => ({ ...t, lista: ativos.filter((p) => p.tipo === t.valor) })).filter((g) => g.lista.length);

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

          <h3>2. O que está vendendo?</h3>
          {itens.map((item, idx) => {
            const p = achar(item.produto_id);
            const e = tentou ? erroLinha(item) : "";
            return (
              <div key={idx} className={e ? "bloco-item bloco-item-erro" : "bloco-item"}>
                <div className="bloco-item-topo">
                  <strong>Item {idx + 1}</strong>
                  {itens.length > 1 && <button type="button" className="btn btn-pequeno" onClick={() => removerLinha(idx)} aria-label={`Tirar item ${idx + 1}`}><Icone nome="lixeira" tamanho={18} /> Tirar</button>}
                </div>
                <div className="form-grid">
                  <Campo rotulo="O que é?" erro={e && !item.produto_id ? e : ""} dica={p ? (p.controla_estoque && !item.de_obra ? `Tem ${quantidadeComUnidade(p.quantidade_estoque, p.unidade)} no estoque · ${precoPorUnidade(p.preco, p.unidade)}` : precoPorUnidade(p.preco, p.unidade)) : ""}>
                    <select className="input" value={item.produto_id} onChange={(ev) => atualizarItem(idx, "produto_id", ev.target.value)} aria-invalid={!!e && !item.produto_id}>
                      <option value="">Escolha…</option>
                      {grupos.map((g) => (
                        <optgroup key={g.valor} label={g.plural}>
                          {g.lista.map((x) => <option key={x.id} value={x.id}>{x.nome}{x.controla_estoque && Number(x.quantidade_estoque) <= 0 ? " (estoque zerado)" : ""}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </Campo>
                  <Campo rotulo="Quanto?" sufixo={p ? simboloUnidade(p.unidade) : ""} erro={e && item.produto_id ? e : ""}>
                    <input className="input com-sufixo" type="number" inputMode="decimal" min="0" step={p && unidadeInfo(p.unidade).inteira ? "1" : "0.01"} value={item.quantidade} onChange={(ev) => atualizarItem(idx, "quantidade", ev.target.value)} aria-invalid={!!e && !!item.produto_id} />
                  </Campo>
                </div>
                {p && p.controla_estoque && (
                  <button type="button" role="switch" aria-checked={item.de_obra} className="interruptor" onClick={() => atualizarItem(idx, "de_obra", !item.de_obra)}>
                    <span className="interruptor-chave" aria-hidden="true"><span /></span>
                    <span>
                      <strong>Material retirado de uma obra</strong>
                      <small>{item.de_obra ? "Marcado: não desconta do estoque. Pode vender mesmo com estoque zerado." : "Marque se o material saiu de uma obra e não do estoque."}</small>
                    </span>
                  </button>
                )}
                <div className="subtotal-bloco"><span>Valor deste item</span><strong>{p ? moeda(Number(p.preco) * (num(item.quantidade) || 0)) : "—"}</strong></div>
              </div>
            );
          })}
          <button type="button" className="btn btn-pequeno" onClick={() => setItens([...itens, { ...ITEM_VAZIO }])}><Icone nome="mais" tamanho={18} /> Adicionar outro item</button>

          <h3>3. Como o cliente vai pagar?</h3>
          <div className="seletor-tipo" role="radiogroup" aria-label="Forma de pagamento da venda">
            <button type="button" role="radio" aria-checked={modoPag === "a_vista"} className="opcao-tipo" onClick={() => setModoPag("a_vista")}>
              <Icone nome="dinheiro" tamanho={34} /><strong>Tudo agora</strong><span>Paga o valor todo na hora.</span>
            </button>
            <button type="button" role="radio" aria-checked={modoPag === "combinado"} className="opcao-tipo" onClick={() => setModoPag("combinado")}>
              <Icone nome="extrato" tamanho={34} /><strong>Uma parte agora e o resto em parcelas</strong><span>Entrada hoje e o resto dividido.</span>
            </button>
            <button type="button" role="radio" aria-checked={modoPag === "a_prazo"} className="opcao-tipo" onClick={() => setModoPag("a_prazo")}>
              <Icone nome="calendario" tamanho={34} /><strong>Paga depois</strong><span>Fica anotado e o cliente paga tudo depois.</span>
            </button>
          </div>

          {modoPag === "a_prazo" && (
            <div className="form-grid">
              <Campo rotulo="Até quando vai pagar?" dica="Opcional.">
                <input className="input" type="date" min={hojeISO()} value={vencimento} onChange={(e) => setVencimento(e.target.value)} />
              </Campo>
              <div className="chips" role="group" aria-label="Atalhos de vencimento" style={{ alignSelf: "end", marginBottom: 20 }}>
                {[7, 15, 30].map((d) => <button key={d} type="button" className="chip" aria-pressed={vencimento === somarDias(hojeISO(), d)} onClick={() => setVencimento(somarDias(hojeISO(), d))}>{d} dias</button>)}
              </div>
            </div>
          )}

          {modoPag === "combinado" && (
            <div className="caixa-combinado">
              <div className="form-grid">
                <Campo rotulo="Quanto paga agora?" sufixo="R$" dica={total > 0 ? `Total da venda: ${moeda(total)}` : ""}>
                  <input className="input com-sufixo" type="number" inputMode="decimal" min="0" step="0.01" value={entradaValor} onChange={(e) => setEntradaValor(e.target.value)} placeholder="0,00" />
                </Campo>
                <div>
                  <span className="campo-rotulo">Como paga a entrada?</span>
                  <div className="chips" role="radiogroup" aria-label="Forma de pagamento da entrada">
                    {FORMAS_PAGAMENTO.map((f) => <button key={f.valor} type="button" role="radio" aria-checked={entradaForma === f.valor} className="chip" aria-pressed={entradaForma === f.valor} onClick={() => setEntradaForma(f.valor)}>{f.nome}</button>)}
                  </div>
                </div>
              </div>
              <div className="form-grid">
                <div>
                  <span className="campo-rotulo">O resto em quantas parcelas?</span>
                  <div className="chips" role="radiogroup" aria-label="Número de parcelas">
                    {[1, 2, 3, 4, 5, 6, 10, 12].map((n) => <button key={n} type="button" role="radio" aria-checked={qtdParcelas === n} className="chip" aria-pressed={qtdParcelas === n} onClick={() => setQtdParcelas(n)}>{n}x</button>)}
                  </div>
                </div>
                <Campo rotulo="Data da 1ª parcela" dica="As outras vêm de 30 em 30 dias.">
                  <input className="input" type="date" min={hojeISO()} value={primeiraParcela} onChange={(e) => setPrimeiraParcela(e.target.value)} />
                </Campo>
              </div>
              {valorEntrada > 0 && valorEntrada < total && cronograma.length > 0 && (
                <div className="resumo-pagamento">
                  <div className="resumo-linha"><span>Paga agora ({FORMAS_PAGAMENTO.find((f) => f.valor === entradaForma)?.nome})</span><strong>{moeda(valorEntrada)}</strong></div>
                  {cronograma.map((c) => (
                    <div key={c.numero} className="resumo-linha"><span>Parcela {c.numero} — vence {dataSimples(c.vencimento)}</span><strong>{moeda(c.valor)}</strong></div>
                  ))}
                </div>
              )}
              {valorEntrada >= total && total > 0 && <Mensagem tipo="aviso">A entrada precisa ser menor que o total. Para pagar tudo agora, escolha “Tudo agora”.</Mensagem>}
            </div>
          )}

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
                      <td>{v.itens.map((i, k) => <div key={k}>{quantidadeComUnidade(i.quantidade, i.unidade)} de {i.produto_nome}{i.de_obra && <span className="selo-obra">de obra</span>}</div>)}</td>
                      <td>{v.tipo === "a_vista" ? "À vista" : v.parcelas && v.parcelas.length ? `Entrada + ${v.parcelas.length}x` : "A prazo"}</td>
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
