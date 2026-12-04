import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import GraficoBalanco from "../components/GraficoBalanco";
import Icone from "../components/Icone";
import BotaoBackup from "../components/BotaoBackup";
import { obterBalanco } from "../services/financeiro";
import { listarCadastros } from "../services/cadastros";
import { listarDespesas, criarDespesa, excluirDespesa } from "../services/despesas";
import { moeda, dataSimples, hojeISO, CATEGORIAS_DESPESA, categoriaDespesa, FORMAS_PAGAMENTO, CADASTRO_POR_CATEGORIA, TIPOS_CADASTRO } from "../utils/formatar";
import { gerarPeriodos, rotuloLongo, PRESETS, inicioDoPeriodo } from "../utils/relatorio";

const num = (v) => Number(String(v).replace(",", "."));
const formato = (v, compacto) => (compacto && v >= 1000 ? `R$ ${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : moeda(v));

export default function Financeiro() {
  const [aba, setAba] = useState("balanco");
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  // ----- Balanço -----
  const [periodo, setPeriodo] = useState("mes");
  const [indice, setIndice] = useState(1);
  const [balanco, setBalanco] = useState(null);
  const hoje = hojeISO();
  const de = inicioDoPeriodo(periodo, PRESETS[periodo][indice].n, hoje);

  const carregarBalanco = useCallback(() => {
    setBalanco(null);
    obterBalanco({ periodo, de, ate: hoje }).then(setBalanco).catch((e) => setErro(e.message));
  }, [periodo, de, hoje]);
  useEffect(() => { carregarBalanco(); }, [carregarBalanco]);

  const linhasGrafico = useMemo(() => {
    if (!balanco) return [];
    const mapa = Object.fromEntries(balanco.linhas.map((l) => [l.periodo, l]));
    return gerarPeriodos(periodo, de, hoje).map((p) => ({
      periodo: p.chave, rotulo: p.rotulo, entradas: mapa[p.chave]?.entradas || 0, saidas: mapa[p.chave]?.saidas || 0
    }));
  }, [balanco, periodo, de, hoje]);

  // ----- Gastos -----
  const [gastos, setGastos] = useState(null);
  const [descricao, setDescricao] = useState("");
  const [valor, setValor] = useState("");
  const [categoria, setCategoria] = useState("combustivel");
  const [dataGasto, setDataGasto] = useState(hoje);
  const [forma, setForma] = useState("");
  const [tentou, setTentou] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [excluir, setExcluir] = useState(null);
  const [cadastros, setCadastros] = useState([]);
  const [cadastroId, setCadastroId] = useState(null);
  const [descAuto, setDescAuto] = useState(false);
  const [obsGasto, setObsGasto] = useState("");

  const carregarGastos = useCallback(() => {
    listarDespesas({ de: inicioDoPeriodo("mes", 3, hojeISO()) }).then(setGastos).catch((e) => setErro(e.message));
  }, []);
  useEffect(() => { carregarGastos(); }, [carregarGastos]);
  useEffect(() => { listarCadastros().then(setCadastros).catch(() => {}); }, []);

  const tipoAtalho = TIPOS_CADASTRO.find((t) => t.valor === (CADASTRO_POR_CATEGORIA[categoria] || [])[0]) || TIPOS_CADASTRO[0];
  const opcoes = cadastros.filter((c) => (CADASTRO_POR_CATEGORIA[categoria] || []).includes(c.tipo));

  function escolherCategoria(v) {
    if (v === categoria) return;
    setCategoria(v);
    if (cadastroId) {
      setCadastroId(null);
      if (descAuto) { setDescricao(""); setDescAuto(false); }
    }
  }
  function escolherCadastro(c) {
    if (cadastroId === c.id) {
      setCadastroId(null);
      if (descAuto) { setDescricao(""); setDescAuto(false); }
      return;
    }
    setCadastroId(c.id);
    setDescricao(`${categoriaDespesa(categoria).nome} — ${c.nome}`);
    setDescAuto(true);
  }

  async function salvarGasto(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!descricao.trim() || !(num(valor) > 0)) { setErro("Escreva com o que foi o gasto e o valor."); return; }
    setEnviando(true);
    try {
      await criarDespesa({ descricao: descricao.trim(), valor: num(valor), categoria, data_despesa: dataGasto || hoje, forma_pagamento: forma || undefined, cadastro_id: cadastroId || undefined, observacao: obsGasto.trim() || undefined });
      setSucesso(`Gasto de ${moeda(num(valor))} anotado.`);
      setDescricao(""); setValor(""); setForma(""); setTentou(false); setCadastroId(null); setDescAuto(false); setObsGasto(""); setDataGasto(hoje);
      carregarGastos(); carregarBalanco();
    } catch (err) { setErro(err.message); }
    finally { setEnviando(false); }
  }

  async function confirmarExcluir() {
    const g = excluir;
    setExcluir(null);
    try {
      await excluirDespesa(g.id);
      setSucesso("Gasto apagado.");
      carregarGastos(); carregarBalanco();
    } catch (err) { setErro(err.message); }
  }

  const totais = balanco?.totais;

  return (
    <Layout>
      <CabecalhoPagina icone="financeiro" titulo="Faturamento" subtitulo="Quanto entrou, quanto saiu e o que sobrou.">
        <BotaoBackup aoSucesso={setSucesso} aoErro={setErro} />
      </CabecalhoPagina>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      <div className="segmentos segmentos-grandes" role="tablist" aria-label="Escolha o que ver">
        <button type="button" role="tab" aria-selected={aba === "balanco"} aria-pressed={aba === "balanco"} onClick={() => setAba("balanco")}><Icone nome="grafico" tamanho={22} /> Entrou e saiu</button>
        <button type="button" role="tab" aria-selected={aba === "gastos"} aria-pressed={aba === "gastos"} onClick={() => setAba("gastos")}><Icone nome="subir" tamanho={22} /> Anotar gastos</button>
      </div>

      {aba === "balanco" && (
        <>
          <div className="card">
            <div className="relatorio-controles">
              <div>
                <span className="campo-rotulo">Ver por</span>
                <div className="segmentos" role="group" aria-label="Agrupar por">
                  {[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([v, r]) => (
                    <button key={v} type="button" aria-pressed={periodo === v} onClick={() => { setPeriodo(v); setIndice(v === "mes" ? 1 : 0); }}>{r}</button>
                  ))}
                </div>
              </div>
              <div>
                <span className="campo-rotulo">Período</span>
                <div className="chips" role="group" aria-label="Período">
                  {PRESETS[periodo].map((p, i) => <button key={p.r} type="button" className="chip" aria-pressed={indice === i} onClick={() => setIndice(i)}>{p.r}</button>)}
                </div>
              </div>
            </div>
          </div>

          {!balanco ? <Carregando texto="Somando o dinheiro…" /> : (
            <>
              <div className="indicadores tres">
                <div className="indicador verde"><span className="indicador-icone"><Icone nome="descer" tamanho={26} /></span><div><strong>{moeda(totais.entradas)}</strong><span className="rotulo">Entrou</span></div></div>
                <div className="indicador alerta"><span className="indicador-icone"><Icone nome="subir" tamanho={26} /></span><div><strong>{moeda(totais.saidas)}</strong><span className="rotulo">Saiu</span></div></div>
                <div className={totais.saldo >= 0 ? "indicador destaque" : "indicador alerta"}><span className="indicador-icone"><Icone nome="dinheiro" tamanho={26} /></span><div><strong>{moeda(totais.saldo)}</strong><span className="rotulo">{totais.saldo >= 0 ? "Sobrou" : "Faltou"}</span></div></div>
              </div>

              {balanco.linhas.length === 0 ? (
                <div className="card"><EstadoVazio icone="financeiro" titulo="Nada entrou nem saiu neste período" texto="Registre vendas e anote os gastos para ver o balanço aqui." /></div>
              ) : (
                <>
                  <div className="card">
                    <h2>Entrou × Saiu</h2>
                    <GraficoBalanco linhas={linhasGrafico} formato={formato} descricao="Barras com o dinheiro que entrou e o que saiu em cada período" />
                    <div className="legenda">
                      <span className="legenda-item"><span className="legenda-cor" style={{ background: "#2a6b37" }} />Entrou</span>
                      <span className="legenda-item"><span className="legenda-cor" style={{ background: "#a8331f" }} />Saiu</span>
                    </div>
                  </div>

                  <div className="card">
                    <h2>Tabela do balanço</h2>
                    <div className="tabela-wrap">
                      <table className="tabela">
                        <thead><tr><th>{periodo === "dia" ? "Dia" : periodo === "semana" ? "Semana" : "Mês"}</th><th className="num">Entrou</th><th className="num">Saiu</th><th className="num">Saldo</th></tr></thead>
                        <tbody>
                          {[...balanco.linhas].reverse().map((l) => (
                            <tr key={l.periodo}>
                              <td>{rotuloLongo(periodo, l.periodo)}</td>
                              <td className="num texto-verde">{moeda(l.entradas)}</td>
                              <td className="num texto-vermelho">{moeda(l.saidas)}</td>
                              <td className={`num ${l.saldo >= 0 ? "texto-verde" : "texto-vermelho"}`}><strong>{moeda(l.saldo)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot><tr><th>Total</th><th className="num">{moeda(totais.entradas)}</th><th className="num">{moeda(totais.saidas)}</th><th className="num">{moeda(totais.saldo)}</th></tr></tfoot>
                      </table>
                    </div>
                  </div>

                  <div className="card">
                    <h2>Movimento detalhado</h2>
                    <div className="tabela-wrap">
                      <table className="tabela">
                        <thead><tr><th>Data</th><th>O que foi</th><th className="num">Valor</th></tr></thead>
                        <tbody>
                          {balanco.movimentos.map((m, i) => (
                            <tr key={i}>
                              <td>{dataSimples(m.dia)}</td>
                              <td>{m.tipo === "entrada" ? m.descricao : `${m.descricao} (${categoriaDespesa(m.origem.replace("Gasto: ", "")).nome})`}</td>
                              <td className={`num ${m.tipo === "entrada" ? "texto-verde" : "texto-vermelho"}`}><strong>{m.tipo === "entrada" ? "+ " : "− "}{moeda(m.valor)}</strong></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}

      {aba === "gastos" && (
        <>
          <form className="card" onSubmit={salvarGasto} noValidate>
            <h2>Anotar um gasto</h2>
            <span className="campo-rotulo">Tipo de gasto</span>
            <div className="categorias" role="radiogroup" aria-label="Tipo de gasto">
              {CATEGORIAS_DESPESA.map((c) => (
                <button key={c.valor} type="button" role="radio" aria-checked={categoria === c.valor} className="categoria" onClick={() => escolherCategoria(c.valor)}>
                  <Icone nome={c.icone} tamanho={28} /><span>{c.nome}</span>
                </button>
              ))}
            </div>
            {categoria !== "impostos" && (
              <div className="escolha-cadastro">
                <span className="campo-rotulo">Escolha da lista <small>(opcional)</small></span>
                {opcoes.length > 0 ? (
                  <div className="chips" role="group" aria-label="Escolher da lista de cadastros">
                    {opcoes.map((c) => (
                      <button key={c.id} type="button" className="chip" aria-pressed={cadastroId === c.id} onClick={() => escolherCadastro(c)}>
                        {c.nome}{categoria === "outros" ? ` · ${TIPOS_CADASTRO.find((t) => t.valor === c.tipo).singular}` : ""}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="dica">Nada cadastrado para este tipo de gasto em Frota e recursos. Cadastre abaixo ou digite a descrição.</p>
                )}
                <Link className="atalho-cadastro" to={`/cadastros?tipo=${tipoAtalho.valor}`}>
                  + Cadastrar {tipoAtalho.valor === "equipamento" ? "novo equipamento na Frota" : `novo ${tipoAtalho.singular.toLowerCase()} em Frota e recursos`}
                </Link>
              </div>
            )}
            <div className="form-grid">
              <Campo rotulo="Com o que foi?" obrigatorio erro={tentou && !descricao.trim() ? "Escreva com o que foi o gasto." : ""}>
                <input className="input" value={descricao} onChange={(e) => { setDescricao(e.target.value); setDescAuto(false); }} placeholder="Ex.: Diesel do caminhão" maxLength={150} />
              </Campo>
              <Campo rotulo="Quanto gastou?" obrigatorio sufixo="R$" erro={tentou && !(num(valor) > 0) ? "Digite o valor." : ""}>
                <input className="input com-sufixo" type="number" inputMode="decimal" min="0" step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} placeholder="0,00" />
              </Campo>
              <Campo rotulo="Quando?">
                <input className="input" type="date" max={hoje} value={dataGasto} onChange={(e) => setDataGasto(e.target.value)} />
              </Campo>
              <Campo rotulo="Como pagou? (opcional)">
                <select className="input" value={forma} onChange={(e) => setForma(e.target.value)}>
                  <option value="">Não lembro / não importa</option>
                  {FORMAS_PAGAMENTO.map((f) => <option key={f.valor} value={f.valor}>{f.nome}</option>)}
                </select>
              </Campo>
            </div>
            <Campo rotulo="Observação (se quiser)" dica="Opcional.">
              <textarea className="input" rows={2} value={obsGasto} onChange={(e) => setObsGasto(e.target.value)} maxLength={500} />
            </Campo>
            <button type="submit" className="btn btn-primario" disabled={enviando}><Icone nome="check" tamanho={22} /> {enviando ? "Salvando…" : "Salvar gasto"}</button>
          </form>

          <div className="card">
            <h2>Gastos dos últimos 3 meses</h2>
            {gastos === null ? <Carregando /> : gastos.length === 0 ? (
              <p className="vazio">Nenhum gasto anotado ainda.</p>
            ) : (
              <div className="tabela-wrap">
                <table className="tabela">
                  <thead><tr><th>Data</th><th>Gasto</th><th>Tipo</th><th className="num">Valor</th><th></th></tr></thead>
                  <tbody>
                    {gastos.map((g) => (
                      <tr key={g.id}>
                        <td>{dataSimples(g.data_despesa)}</td>
                        <td>{g.descricao}{g.observacao && <small className="obs-gasto">{g.observacao}</small>}</td>
                        <td>{categoriaDespesa(g.categoria).nome}</td>
                        <td className="num texto-vermelho"><strong>{moeda(g.valor)}</strong></td>
                        <td><button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setExcluir(g)}><Icone nome="lixeira" tamanho={18} /> Apagar</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Confirmar
        aberto={!!excluir}
        perigo
        titulo="Apagar este gasto?"
        texto={excluir ? `${excluir.descricao} — ${moeda(excluir.valor)}. Ele deixa de aparecer no balanço.` : ""}
        rotuloConfirmar="Sim, apagar"
        onConfirmar={confirmarExcluir}
        onCancelar={() => setExcluir(null)}
      />
    </Layout>
  );
}
