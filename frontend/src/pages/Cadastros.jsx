import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import Confirmar from "../components/Confirmar";
import Icone from "../components/Icone";
import { listarCadastros, criarCadastro, atualizarCadastro, excluirCadastro } from "../services/cadastros";
import { TIPOS_CADASTRO } from "../utils/formatar";

export default function Cadastros() {
  const [params] = useSearchParams();
  const tipoInicial = TIPOS_CADASTRO.some((t) => t.valor === params.get("tipo")) ? params.get("tipo") : "equipamento";
  const [tipo, setTipo] = useState(tipoInicial);
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [nome, setNome] = useState("");
  const [obs, setObs] = useState("");
  const [editandoId, setEditandoId] = useState(null);
  const [tentou, setTentou] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [excluir, setExcluir] = useState(null);

  const info = TIPOS_CADASTRO.find((t) => t.valor === tipo);

  async function carregar() {
    try { setLista(await listarCadastros()); }
    catch (e) { setErro(e.message); setLista([]); }
  }
  useEffect(() => { carregar(); }, []);

  function limpar() { setNome(""); setObs(""); setEditandoId(null); setTentou(false); }
  function trocarTipo(v) { setTipo(v); limpar(); setErro(""); setSucesso(""); }

  function iniciarEdicao(c) {
    setEditandoId(c.id); setNome(c.nome); setObs(c.observacao || ""); setTentou(false); setErro(""); setSucesso("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function salvar(e) {
    e.preventDefault();
    setErro(""); setSucesso(""); setTentou(true);
    if (!nome.trim()) { setErro(`Escreva o nome ${info.artigo}.`); return; }
    setSalvando(true);
    try {
      const corpo = { tipo, nome: nome.trim(), observacao: obs.trim() || undefined };
      if (editandoId) await atualizarCadastro(editandoId, corpo); else await criarCadastro(corpo);
      setSucesso(editandoId ? "Cadastro atualizado." : `“${nome.trim()}” foi cadastrado.`);
      limpar();
      await carregar();
    } catch (err) { setErro(err.message); }
    finally { setSalvando(false); }
  }

  async function confirmarExcluir() {
    const c = excluir; setExcluir(null);
    try {
      await excluirCadastro(c.id);
      setSucesso(`“${c.nome}” foi excluído. Os gastos já anotados continuam no balanço.`);
      if (editandoId === c.id) limpar();
      await carregar();
    } catch (err) { setErro(err.message); }
  }

  const itens = (lista || []).filter((c) => c.tipo === tipo);
  const contar = (v) => (lista || []).filter((c) => c.tipo === v).length;

  return (
    <Layout>
      <CabecalhoPagina icone="cadastro" titulo="Frota e recursos" subtitulo="Máquinas, veículos, funcionários e materiais da empresa, para escolher na hora de anotar um gasto." />
      <p className="microcopy">
        {tipo === "equipamento"
          ? "Cadastre aqui as máquinas e veículos da sua empresa para acompanhamento interno e lançamento de custos (manutenção, combustível)."
          : tipo === "funcionario"
            ? "Cadastre aqui as pessoas da equipe para lançar custos como salários e diárias."
            : "Cadastre aqui os materiais usados internamente para lançar custos de compra. O que você vende fica em Catálogo de vendas."}
      </p>

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      <div className="segmentos segmentos-grandes" role="tablist" aria-label="Escolha o que cadastrar">
        {TIPOS_CADASTRO.map((t) => (
          <button key={t.valor} type="button" role="tab" aria-selected={tipo === t.valor} aria-pressed={tipo === t.valor} onClick={() => trocarTipo(t.valor)}>
            <Icone nome={t.icone} tamanho={22} /> {t.plural}{lista ? ` (${contar(t.valor)})` : ""}
          </button>
        ))}
      </div>

      <form className="card" onSubmit={salvar} noValidate>
        <h2>{editandoId ? `Editar ${info.singular}` : `Cadastrar ${info.singular}`}</h2>
        <div className="form-grid">
          <Campo rotulo="Nome" obrigatorio erro={tentou && !nome.trim() ? `Escreva o nome ${info.artigo}.` : ""}>
            <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={100} placeholder={info.exemplo} />
          </Campo>
          <Campo rotulo="Observação (se quiser)" dica="Opcional. Ex.: placa, função, fornecedor.">
            <input className="input" value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} />
          </Campo>
        </div>
        <div className="acoes">
          <button type="submit" className="btn btn-primario" disabled={salvando}><Icone nome="check" tamanho={22} /> {salvando ? "Salvando…" : editandoId ? "Salvar alterações" : "Cadastrar"}</button>
          {editandoId && <button type="button" className="btn" onClick={limpar}>Cancelar</button>}
        </div>
      </form>

      <div className="card">
        <h2>{info.plural} cadastrados</h2>
        {lista === null ? <Carregando /> : itens.length === 0 ? (
          <EstadoVazio icone={info.icone} titulo={`Nenhum ${info.singular} cadastrado`} texto={`Cadastre acima. Depois, ao anotar um gasto, é só escolher ${info.artigo} na lista.`} />
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead><tr><th>Nome</th><th>Observação</th><th>Ações</th></tr></thead>
              <tbody>
                {itens.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.nome}</strong></td>
                    <td>{c.observacao || <span className="dica">—</span>}</td>
                    <td>
                      <div className="acoes">
                        <button type="button" className="btn btn-pequeno" onClick={() => iniciarEdicao(c)}><Icone nome="editar" tamanho={18} /> Editar</button>
                        <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setExcluir(c)}><Icone nome="lixeira" tamanho={18} /> Excluir</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Confirmar
        aberto={!!excluir}
        perigo
        titulo={`Excluir ${excluir?.nome || ""}?`}
        texto="Ele some da lista de escolha. Os gastos que já foram anotados com ele continuam no balanço."
        rotuloConfirmar="Sim, excluir"
        onConfirmar={confirmarExcluir}
        onCancelar={() => setExcluir(null)}
      />
    </Layout>
  );
}
