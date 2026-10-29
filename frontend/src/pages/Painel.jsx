import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import AlertaEstoque from "../components/AlertaEstoque";
import GraficoBarras from "../components/GraficoBarras";
import Icone from "../components/Icone";
import Carregando from "../components/Carregando";
import { obterMeuId } from "../services/auth";
import { listarProdutos } from "../services/produtos";
import { listarClientes } from "../services/clientes";
import { listarVendas } from "../services/vendas";
import { obterRelatorioVendas } from "../services/relatorios";
import { copiarTexto, moeda, hojeISO, somarDias } from "../utils/formatar";
import { gerarPeriodos, listarMateriais, montarValores, formatoValor } from "../utils/relatorio";

export default function Painel() {
  const nome = localStorage.getItem("sgcc_nome");
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [resumo, setResumo] = useState(null);
  const [semana, setSemana] = useState(null);

  useEffect(() => {
    obterMeuId()
      .then((id) => setLinkCatalogo(`${window.location.origin}/catalogo/${id}`))
      .catch(() => {});

    const hoje = hojeISO();
    const inicioMes = `${hoje.slice(0, 8)}01`;
    const de = somarDias(hoje, -6);

    // Indicadores do topo do painel (se falhar, só não aparecem)
    Promise.all([
      listarProdutos(),
      listarClientes(),
      listarVendas({ de: inicioMes }),
      obterRelatorioVendas({ periodo: "dia", de, ate: hoje })
    ])
      .then(([produtos, clientes, vendasMes, relatorio]) => {
        const naoCanceladas = vendasMes.filter((v) => v.status !== "cancelado");
        const vendidoHoje = relatorio.linhas.filter((l) => l.periodo === hoje).reduce((t, l) => t + l.valor, 0);
        setResumo({
          estoqueBaixo: produtos.filter((p) => p.estoque_baixo).length,
          aReceber: clientes.reduce((total, c) => total + Number(c.saldo_devedor || 0), 0),
          vendidoNoMes: naoCanceladas.reduce((total, v) => total + Number(v.valor_total), 0),
          vendidoHoje
        });
        setSemana({ de, ate: hoje, linhas: relatorio.linhas });
      })
      .catch(() => setResumo(false));
  }, []);

  async function copiarLink() {
    const ok = await copiarTexto(linkCatalogo);
    if (!ok) {
      window.prompt("Copie o link abaixo:", linkCatalogo);
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  const materiais = semana ? listarMateriais(semana.linhas) : [];

  return (
    <Layout>
      <CabecalhoPagina icone="painel" titulo={`Olá, ${nome}`} subtitulo="Resumo de hoje da Terras e Britas." />

      <AlertaEstoque />

      {resumo === null && <Carregando texto="Carregando o resumo…" />}

      {resumo && (
        <div className="indicadores">
          <div className="indicador destaque">
            <span className="indicador-icone"><Icone nome="dinheiro" tamanho={26} /></span>
            <div><strong>{moeda(resumo.vendidoHoje)}</strong><span className="rotulo">Vendido hoje</span></div>
          </div>
          <div className="indicador">
            <span className="indicador-icone"><Icone nome="vendas" tamanho={26} /></span>
            <div><strong>{moeda(resumo.vendidoNoMes)}</strong><span className="rotulo">Vendido neste mês</span></div>
          </div>
          <div className="indicador alerta">
            <span className="indicador-icone"><Icone nome="clientes" tamanho={26} /></span>
            <div><strong>{moeda(resumo.aReceber)}</strong><span className="rotulo">A receber dos clientes</span></div>
          </div>
          <div className="indicador">
            <span className="indicador-icone"><Icone nome="estoque" tamanho={26} /></span>
            <div><strong>{resumo.estoqueBaixo}</strong><span className="rotulo">{resumo.estoqueBaixo === 1 ? "Material acabando" : "Materiais acabando"}</span></div>
          </div>
        </div>
      )}

      <div className="acoes-rapidas">
        <Link to="/vendas" className="acao-rapida"><Icone nome="vendas" tamanho={38} /><div><strong>Nova venda</strong><span>À vista ou a prazo, com entrega</span></div></Link>
        <Link to="/clientes" className="acao-rapida"><Icone nome="clientes" tamanho={38} /><div><strong>Clientes</strong><span>Cobrar e receber pagamentos</span></div></Link>
        <Link to="/estoque" className="acao-rapida"><Icone nome="estoque" tamanho={38} /><div><strong>Estoque</strong><span>Quanto tem de cada material</span></div></Link>
        <Link to="/relatorios" className="acao-rapida"><Icone nome="relatorios" tamanho={38} /><div><strong>Relatórios</strong><span>Vendas por dia, semana e mês</span></div></Link>
      </div>

      {semana && (
        <div className="card">
          <div className="card-cabecalho">
            <h2>Vendas dos últimos 7 dias</h2>
            <Link to="/relatorios" className="btn btn-pequeno">Ver relatório completo</Link>
          </div>
          {semana.linhas.length === 0 ? (
            <p className="vazio">Nenhuma venda nos últimos 7 dias. Quando você registrar vendas, elas aparecem aqui.</p>
          ) : (
            <>
              <GraficoBarras
                periodos={gerarPeriodos("dia", semana.de, semana.ate)}
                series={materiais}
                valores={montarValores(semana.linhas, "valor", null)}
                formato={formatoValor}
                descricao="Vendas em reais por dia nos últimos 7 dias, separadas por material"
              />
              <div className="legenda">
                {materiais.map((m) => (
                  <span key={m.id} className="legenda-item"><span className="legenda-cor" style={{ background: m.cor }} />{m.nome}</span>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {linkCatalogo && (
        <div className="caixa-link">
          <strong>Catálogo público</strong> — envie este link aos clientes para verem os materiais e pedirem pelo WhatsApp:
          <code>{linkCatalogo}</code>
          <div className="acoes">
            <button type="button" className="btn btn-primario btn-pequeno" onClick={copiarLink}>
              <Icone nome={copiado ? "check" : "copiar"} tamanho={20} /> {copiado ? "Link copiado" : "Copiar link"}
            </button>
            <a className="btn btn-pequeno" href={linkCatalogo} target="_blank" rel="noreferrer">
              <Icone nome="olho" tamanho={20} /> Abrir catálogo
            </a>
          </div>
        </div>
      )}
    </Layout>
  );
}
