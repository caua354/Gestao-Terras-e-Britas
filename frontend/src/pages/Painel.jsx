import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import CabecalhoPagina from "../components/CabecalhoPagina";
import AlertaEstoque from "../components/AlertaEstoque";
import GraficoVendas from "../components/GraficoVendas";
import Icone from "../components/Icone";
import Carregando from "../components/Carregando";
import Mensagem from "../components/Mensagem";
import BotaoBackup from "../components/BotaoBackup";
import { obterMeuId } from "../services/auth";
import { listarProdutos } from "../services/produtos";
import { listarClientes } from "../services/clientes";
import { listarVendas } from "../services/vendas";
import { obterRelatorioVendas } from "../services/relatorios";
import { obterBalanco } from "../services/financeiro";
import { copiarTexto, moeda, hojeISO, somarDias } from "../utils/formatar";

export default function Painel() {
  const nome = localStorage.getItem("sgcc_nome");
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [avisoBackup, setAvisoBackup] = useState("");
  const [erroBackup, setErroBackup] = useState("");
  const [resumo, setResumo] = useState(null);
  const [balanco, setBalanco] = useState(null);
  const [periodoGrafico, setPeriodoGrafico] = useState("mes"); // o painel abre nas vendas do mês

  useEffect(() => {
    obterMeuId()
      .then((id) => setLinkCatalogo(`${window.location.origin}/catalogo/${id}`))
      .catch(() => {});

    const hoje = hojeISO();
    const inicioMes = `${hoje.slice(0, 8)}01`;
    const de = somarDias(hoje, -6);
    obterBalanco({ periodo: "mes", de: inicioMes, ate: hoje }).then((b) => setBalanco(b.totais)).catch(() => {});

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

  return (
    <Layout>
      <CabecalhoPagina icone="painel" titulo={`Olá, ${nome}`} subtitulo="Aqui está o resumo da Terras e Britas." />

      <AlertaEstoque />

      <GraficoVendas periodo={periodoGrafico} aoMudarPeriodo={setPeriodoGrafico} />

      {resumo === null && <Carregando texto="Carregando o resumo…" />}

      {resumo && (
        <div className="indicadores compacto">
          {periodoGrafico !== "dia" && (
            <div className="indicador destaque">
              <span className="indicador-icone"><Icone nome="dinheiro" tamanho={22} /></span>
              <div><strong>{moeda(resumo.vendidoHoje)}</strong><span className="rotulo">Vendido hoje</span></div>
            </div>
          )}
          {periodoGrafico !== "mes" && (
            <div className="indicador">
              <span className="indicador-icone"><Icone nome="vendas" tamanho={22} /></span>
              <div><strong>{moeda(resumo.vendidoNoMes)}</strong><span className="rotulo">Vendido neste mês</span></div>
            </div>
          )}
          <div className="indicador alerta">
            <span className="indicador-icone"><Icone nome="clientes" tamanho={22} /></span>
            <div><strong>{moeda(resumo.aReceber)}</strong><span className="rotulo">A receber dos clientes</span></div>
          </div>
          <div className={resumo.estoqueBaixo > 0 ? "indicador alerta" : "indicador"}>
            <span className="indicador-icone"><Icone nome="estoque" tamanho={22} /></span>
            <div><strong>{resumo.estoqueBaixo}</strong><span className="rotulo">{resumo.estoqueBaixo === 1 ? "Material acabando" : "Materiais acabando"}</span></div>
          </div>
        </div>
      )}

      {balanco && (
        <div className="card card-compacto">
          <div className="card-cabecalho">
            <h2>Faturamento do mês</h2>
            <Link to="/financeiro" className="btn btn-pequeno">Ver tudo</Link>
          </div>
          <div className="duelo">
            <div className="duelo-linha entrou">
              <span className="duelo-nome"><Icone nome="descer" tamanho={22} /> Entrou</span>
              <div className="duelo-trilho"><div className="duelo-barra" style={{ width: `${Math.max(balanco.entradas, balanco.saidas) ? (balanco.entradas / Math.max(balanco.entradas, balanco.saidas)) * 100 : 0}%` }} /></div>
              <strong>{moeda(balanco.entradas)}</strong>
            </div>
            <div className="duelo-linha saiu">
              <span className="duelo-nome"><Icone nome="subir" tamanho={22} /> Saiu</span>
              <div className="duelo-trilho"><div className="duelo-barra" style={{ width: `${Math.max(balanco.entradas, balanco.saidas) ? (balanco.saidas / Math.max(balanco.entradas, balanco.saidas)) * 100 : 0}%` }} /></div>
              <strong>{moeda(balanco.saidas)}</strong>
            </div>
            <div className={balanco.saldo >= 0 ? "duelo-saldo positivo" : "duelo-saldo negativo"}>
              {balanco.saldo >= 0 ? "Sobrou" : "Faltou"} <strong>{moeda(Math.abs(balanco.saldo))}</strong>
            </div>
          </div>
        </div>
      )}

      <h2 className="titulo-secao">O que você quer fazer?</h2>
      <div className="acoes-rapidas">
        <Link to="/vendas" className="acao-rapida"><Icone nome="vendas" tamanho={38} /><div><strong>Vender</strong><span>À vista, a prazo ou combinado</span></div></Link>
        <Link to="/clientes" className="acao-rapida"><Icone nome="clientes" tamanho={38} /><div><strong>Receber de cliente</strong><span>Cobrar e anotar pagamento</span></div></Link>
        <Link to="/financeiro" className="acao-rapida"><Icone nome="financeiro" tamanho={38} /><div><strong>Anotar um gasto</strong><span>Diesel, peça, funcionário…</span></div></Link>
        <Link to="/propostas" className="acao-rapida"><Icone nome="proposta" tamanho={38} /><div><strong>Fazer proposta</strong><span>Montar e enviar pelo WhatsApp</span></div></Link>
        <Link to="/estoque" className="acao-rapida"><Icone nome="estoque" tamanho={38} /><div><strong>Estoque</strong><span>Quanto tem de cada material</span></div></Link>
        <Link to="/relatorios" className="acao-rapida"><Icone nome="relatorios" tamanho={38} /><div><strong>Relatórios</strong><span>Vendas por dia, semana e mês</span></div></Link>
      </div>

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

      <div className="card card-compacto">
        <h2>Cópia de segurança</h2>
        <p>Baixe uma planilha com tudo o que foi vendido e gasto. Guarde o arquivo de vez em quando (por exemplo, uma vez por mês): se o site sair do ar, seus dados continuam com você.</p>
        <Mensagem tipo="sucesso" onFechar={() => setAvisoBackup("")}>{avisoBackup}</Mensagem>
        <Mensagem tipo="erro" onFechar={() => setErroBackup("")}>{erroBackup}</Mensagem>
        <div className="acoes">
          <BotaoBackup aoSucesso={setAvisoBackup} aoErro={setErroBackup} />
        </div>
      </div>
    </Layout>
  );
}
