import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import AlertaEstoque from "../components/AlertaEstoque";
import { obterMeuId } from "../services/auth";
import { listarProdutos } from "../services/produtos";
import { listarClientes } from "../services/clientes";
import { listarVendas } from "../services/vendas";
import { copiarTexto, moeda } from "../utils/formatar";

// Primeiro dia do mês atual no formato AAAA-MM-DD
function inicioDoMes() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-01`;
}

export default function Painel() {
  const nome = localStorage.getItem("sgcc_nome");
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [resumo, setResumo] = useState(null);

  useEffect(() => {
    obterMeuId()
      .then((id) => setLinkCatalogo(`${window.location.origin}/catalogo/${id}`))
      .catch(() => {});

    // Indicadores do topo do painel (se falhar, só não aparecem)
    Promise.all([listarProdutos(), listarClientes(), listarVendas({ de: inicioDoMes() })])
      .then(([produtos, clientes, vendasMes]) => {
        setResumo({
          materiais: produtos.length,
          estoqueBaixo: produtos.filter((p) => p.estoque_baixo).length,
          aReceber: clientes.reduce((total, c) => total + Number(c.saldo_devedor || 0), 0),
          vendidoNoMes: vendasMes.reduce((total, v) => total + Number(v.valor_total), 0)
        });
      })
      .catch(() => {});
  }, []);

  async function copiarLink() {
    const ok = await copiarTexto(linkCatalogo);
    if (!ok) {
      window.prompt("Copie o link abaixo:", linkCatalogo);
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <Layout>
      <h1>Painel</h1>
      <p className="subtitulo">Bem-vindo, {nome}. Resumo da operação.</p>

      <AlertaEstoque />

      {resumo && (
        <div className="indicadores">
          <div className="indicador destaque"><strong>{moeda(resumo.vendidoNoMes)}</strong><span>Vendido neste mês</span></div>
          <div className="indicador alerta"><strong>{moeda(resumo.aReceber)}</strong><span>A receber dos clientes</span></div>
          <div className="indicador"><strong>{resumo.materiais}</strong><span>Materiais cadastrados</span></div>
          <div className="indicador"><strong>{resumo.estoqueBaixo}</strong><span>Com estoque baixo</span></div>
        </div>
      )}

      {linkCatalogo && (
        <div className="caixa-link">
          <strong>Catálogo público</strong> — envie este link aos clientes para pedirem pelo WhatsApp:
          <code>{linkCatalogo}</code>
          <div className="acoes">
            <button className="btn btn-primario btn-pequeno" onClick={copiarLink}>
              {copiado ? "Link copiado" : "Copiar link"}
            </button>
            <a className="btn btn-pequeno" href={linkCatalogo} target="_blank" rel="noreferrer">
              Abrir catálogo
            </a>
          </div>
        </div>
      )}

      <div className="atalhos">
        <Link to="/produtos" className="atalho"><strong>Materiais</strong><span>Brita, areia, aterro e estoque</span></Link>
        <Link to="/clientes" className="atalho"><strong>Clientes</strong><span>Saldo a receber e cobrança</span></Link>
        <Link to="/vendas" className="atalho"><strong>Vendas</strong><span>À vista ou fiado, vários materiais</span></Link>
        <Link to="/historico" className="atalho"><strong>Histórico</strong><span>Vendas por cliente e período</span></Link>
      </div>
    </Layout>
  );
}
