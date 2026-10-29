import { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { listarVendas } from "../services/vendas";
import { listarClientes } from "../services/clientes";
import { moeda, data, precoPorUnidade, quantidadeComUnidade } from "../utils/formatar";

const FILTROS_VAZIOS = { cliente_id: "", tipo: "", status: "", de: "", ate: "" };

// RF10 — Histórico de vendas e clientes, com filtros por cliente, tipo, status e período
export default function Historico() {
  const [clientes, setClientes] = useState([]);
  const [vendas, setVendas] = useState([]);
  const [filtros, setFiltros] = useState(FILTROS_VAZIOS);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  async function buscar(filtrosAtuais) {
    setErro("");
    setCarregando(true);
    try {
      setVendas(await listarVendas(filtrosAtuais));
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    listarClientes().then(setClientes).catch(() => {});
    buscar(FILTROS_VAZIOS);
  }, []);

  function atualizar(campo, valor) {
    setFiltros({ ...filtros, [campo]: valor });
  }

  function handleFiltrar(e) {
    e.preventDefault();
    if (filtros.de && filtros.ate && filtros.de > filtros.ate) {
      setErro("A data inicial não pode ser depois da data final.");
      return;
    }
    buscar(filtros);
  }

  function limparFiltros() {
    setFiltros(FILTROS_VAZIOS);
    buscar(FILTROS_VAZIOS);
  }

  const soma = (lista, funcao) => lista.reduce((total, v) => total + funcao(v), 0);
  const totalVendido = soma(vendas, (v) => Number(v.valor_total));
  const totalAVista = soma(vendas.filter((v) => v.tipo === "a_vista"), (v) => Number(v.valor_total));
  const totalFiado = soma(vendas.filter((v) => v.tipo === "fiado"), (v) => Number(v.valor_total));
  const totalAReceber = soma(
    vendas.filter((v) => v.tipo === "fiado" && v.status === "aberto"),
    (v) => Number(v.valor_total) - Number(v.total_pago)
  );

  return (
    <Layout>
      <h1>Histórico</h1>
      <p className="subtitulo">Consulte as vendas por cliente, forma de pagamento e período</p>

      <form onSubmit={handleFiltrar} className="card">
        <h2>Filtros</h2>
        <div className="form-grid">
          <label className="campo">
            Cliente
            <select className="input" value={filtros.cliente_id} onChange={(e) => atualizar("cliente_id", e.target.value)}>
              <option value="">Todos</option>
              {clientes.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
          </label>
          <label className="campo">
            Forma de pagamento
            <select className="input" value={filtros.tipo} onChange={(e) => atualizar("tipo", e.target.value)}>
              <option value="">Todas</option>
              <option value="a_vista">À vista</option>
              <option value="fiado">Fiado</option>
            </select>
          </label>
          <label className="campo">
            Situação
            <select className="input" value={filtros.status} onChange={(e) => atualizar("status", e.target.value)}>
              <option value="">Todas</option>
              <option value="aberto">Em aberto</option>
              <option value="quitado">Quitadas</option>
            </select>
          </label>
          <label className="campo">
            De
            <input className="input" type="date" value={filtros.de} onChange={(e) => atualizar("de", e.target.value)} />
          </label>
          <label className="campo">
            Até
            <input className="input" type="date" value={filtros.ate} onChange={(e) => atualizar("ate", e.target.value)} />
          </label>
        </div>

        {erro && <div className="msg-erro">{erro}</div>}

        <div className="acoes">
          <button type="submit" className="btn btn-primario">Filtrar</button>
          <button type="button" className="btn" onClick={limparFiltros}>Limpar filtros</button>
        </div>
      </form>

      <div className="indicadores">
        <div className="indicador destaque"><strong>{moeda(totalVendido)}</strong><span>Total vendido ({vendas.length} vendas)</span></div>
        <div className="indicador"><strong>{moeda(totalAVista)}</strong><span>Vendas à vista</span></div>
        <div className="indicador"><strong>{moeda(totalFiado)}</strong><span>Vendas fiadas</span></div>
        <div className="indicador alerta"><strong>{moeda(totalAReceber)}</strong><span>Ainda a receber</span></div>
      </div>

      <div className="card">
        <h2>Vendas</h2>
        {carregando ? (
          <p className="vazio">Carregando...</p>
        ) : vendas.length === 0 ? (
          <p className="vazio">Nenhuma venda encontrada para os filtros escolhidos.</p>
        ) : (
          <div className="tabela-wrap">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Cliente</th>
                  <th>Itens</th>
                  <th>Tipo</th>
                  <th>Total</th>
                  <th>Pago</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {vendas.map((v) => (
                  <tr key={v.id}>
                    <td>{data(v.data_venda)}</td>
                    <td>{v.cliente_nome}</td>
                    <td>
                      <ul className="lista-itens">
                        {v.itens.map((item, i) => (
                          <li key={i}>{quantidadeComUnidade(item.quantidade, item.unidade)} — {item.produto_nome} ({precoPorUnidade(item.preco_unitario, item.unidade)})</li>
                        ))}
                      </ul>
                    </td>
                    <td>{v.tipo === "a_vista" ? "À vista" : "Fiado"}</td>
                    <td>{moeda(v.valor_total)}</td>
                    <td>{v.tipo === "fiado" ? moeda(v.total_pago) : "—"}</td>
                    <td>
                      {v.status === "quitado" ? (
                        <span className="badge badge-ok">Quitado</span>
                      ) : (
                        <span className="badge badge-aviso">Em aberto</span>
                      )}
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
