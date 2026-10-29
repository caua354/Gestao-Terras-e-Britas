import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";
import Carregando from "../components/Carregando";
import EstadoVazio from "../components/EstadoVazio";
import BotaoCancelarVenda from "../components/BotaoCancelarVenda";
import Icone from "../components/Icone";
import { listarVendas } from "../services/vendas";
import { listarClientes } from "../services/clientes";
import { moeda, data, quantidadeComUnidade, statusVenda } from "../utils/formatar";

const VAZIO = { cliente_id: "", tipo: "", status: "", de: "", ate: "" };
const soma = (lista, f) => lista.reduce((t, x) => t + f(x), 0);

export default function Historico() {
  const [clientes, setClientes] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [filtros, setFiltros] = useState(VAZIO);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function buscar(f) {
    setCarregando(true);
    try { setVendas(await listarVendas(f)); }
    catch (err) { setErro(err.message); }
    finally { setCarregando(false); }
  }
  useEffect(() => { listarClientes().then(setClientes).catch(() => {}); buscar(VAZIO); }, []);

  const atualizar = (campo, valor) => setFiltros((f) => ({ ...f, [campo]: valor }));
  function aplicar(e) {
    e.preventDefault();
    setErro(""); setSucesso("");
    if (filtros.de && filtros.ate && filtros.de > filtros.ate) { setErro("A data inicial não pode ser depois da final."); return; }
    buscar(filtros);
  }
  function limpar() { setFiltros(VAZIO); setErro(""); buscar(VAZIO); }

  const validas = vendas.filter((v) => v.status !== "cancelado");
  const totalVendido = soma(validas, (v) => Number(v.valor_total));
  const totalAVista = soma(validas.filter((v) => v.tipo === "a_vista"), (v) => Number(v.valor_total));
  const totalAPrazo = soma(validas.filter((v) => v.tipo === "fiado"), (v) => Number(v.valor_total));
  const aReceber = soma(validas.filter((v) => v.tipo === "fiado"), (v) => Number(v.valor_total) - Number(v.total_pago));

  return (
    <Layout>
      <CabecalhoPagina icone="historico" titulo="Histórico de vendas" subtitulo="Consulte tudo o que foi vendido, com filtros por cliente, situação e período." />

      <Mensagem tipo="sucesso" onFechar={() => setSucesso("")}>{sucesso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>

      <form className="card" onSubmit={aplicar}>
        <div className="form-grid">
          <Campo rotulo="Cliente">
            <select className="input" value={filtros.cliente_id} onChange={(e) => atualizar("cliente_id", e.target.value)}>
              <option value="">Todos</option>
              {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Pagamento">
            <select className="input" value={filtros.tipo} onChange={(e) => atualizar("tipo", e.target.value)}>
              <option value="">Todos</option><option value="a_vista">À vista</option><option value="fiado">A prazo</option>
            </select>
          </Campo>
          <Campo rotulo="Situação">
            <select className="input" value={filtros.status} onChange={(e) => atualizar("status", e.target.value)}>
              <option value="">Todas</option><option value="em_aberto">Em aberto</option><option value="quitado">Quitadas</option><option value="cancelado">Canceladas</option>
            </select>
          </Campo>
          <Campo rotulo="De"><input className="input" type="date" value={filtros.de} onChange={(e) => atualizar("de", e.target.value)} /></Campo>
          <Campo rotulo="Até"><input className="input" type="date" value={filtros.ate} onChange={(e) => atualizar("ate", e.target.value)} /></Campo>
        </div>
        <div className="acoes">
          <button type="submit" className="btn btn-primario"><Icone nome="busca" tamanho={22} /> Filtrar</button>
          <button type="button" className="btn" onClick={limpar}>Limpar filtros</button>
        </div>
      </form>

      <div className="indicadores">
        <div className="indicador destaque"><span className="indicador-icone"><Icone nome="dinheiro" tamanho={26} /></span><div><strong>{moeda(totalVendido)}</strong><span className="rotulo">Total vendido</span></div></div>
        <div className="indicador"><span className="indicador-icone"><Icone nome="check" tamanho={26} /></span><div><strong>{moeda(totalAVista)}</strong><span className="rotulo">À vista</span></div></div>
        <div className="indicador"><span className="indicador-icone"><Icone nome="calendario" tamanho={26} /></span><div><strong>{moeda(totalAPrazo)}</strong><span className="rotulo">A prazo</span></div></div>
        <div className="indicador alerta"><span className="indicador-icone"><Icone nome="clientes" tamanho={26} /></span><div><strong>{moeda(aReceber)}</strong><span className="rotulo">Ainda a receber</span></div></div>
      </div>

      <div className="card">
        {carregando ? <Carregando texto="Buscando vendas…" /> : vendas.length === 0 ? (
          <EstadoVazio icone="busca" titulo="Nenhuma venda encontrada" texto="Tente mudar ou limpar os filtros." />
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead><tr><th>Data</th><th>Cliente</th><th>Itens</th><th>Entrega</th><th>Pagamento</th><th className="num">Total</th><th className="num">Pago</th><th>Situação</th><th></th></tr></thead>
              <tbody>
                {vendas.map((v) => {
                  const s = statusVenda(v.status);
                  return (
                    <tr key={v.id} className={v.status === "cancelado" ? "linha-inativa" : ""}>
                      <td>{data(v.data_venda)}</td>
                      <td>{v.cliente_nome}</td>
                      <td>{v.itens.map((i, k) => <div key={k}>{quantidadeComUnidade(i.quantidade, i.unidade)} de {i.produto_nome}</div>)}</td>
                      <td>{v.local_entrega || "—"}</td>
                      <td>{v.tipo === "a_vista" ? "À vista" : "A prazo"}{v.data_vencimento && v.status !== "quitado" && v.status !== "cancelado" && <small style={{ display: "block" }}>vence {data(v.data_vencimento)}</small>}</td>
                      <td className="num">{moeda(v.valor_total)}</td>
                      <td className="num">{v.tipo === "fiado" ? moeda(v.total_pago) : "—"}</td>
                      <td><span className={`badge ${s.classe}`}>{v.tipo === "a_vista" && v.status !== "cancelado" ? "Pago" : s.rotulo}</span></td>
                      <td><BotaoCancelarVenda venda={v} onFeito={(m) => { setSucesso(m); buscar(filtros); }} onErro={setErro} /></td>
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
