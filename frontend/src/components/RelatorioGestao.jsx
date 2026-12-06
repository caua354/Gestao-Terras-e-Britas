import { useState } from "react";
import Campo from "./Campo";
import Mensagem from "./Mensagem";
import Icone from "./Icone";
import { baixarPlanilhaGestao, baixarRelatorioGestao } from "../services/backup";

export const PERIODOS_GESTAO = [
  { valor: "dia", rotulo: "Hoje" },
  { valor: "semana", rotulo: "Últimos 7 dias" },
  { valor: "mes", rotulo: "Últimos 30 dias" },
  { valor: "3meses", rotulo: "Últimos 3 meses" },
  { valor: "6meses", rotulo: "Últimos 6 meses" },
  { valor: "ano", rotulo: "Último ano" },
  { valor: "tudo", rotulo: "Todo o período" }
];

// Cartão "Relatório de gestão": escolhe o período e baixa a planilha (Excel) ou o relatório (PDF).
// Escolhendo "Todo o período", a planilha serve como cópia de segurança completa dos dados.
export default function RelatorioGestao() {
  const [periodo, setPeriodo] = useState("tudo");
  const [gerando, setGerando] = useState(""); // "planilha" | "pdf" | ""
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");

  async function baixar(tipo) {
    setAviso(""); setErro("");
    setGerando(tipo);
    try {
      if (tipo === "planilha") {
        await baixarPlanilhaGestao(periodo);
        setAviso("Planilha de gestão baixada. Guarde o arquivo em um lugar seguro (computador, pen drive ou Google Drive).");
      } else {
        await baixarRelatorioGestao(periodo);
        setAviso("Relatório de gestão baixado.");
      }
    } catch (err) {
      setErro(err.message || "Não foi possível gerar o arquivo. Tente de novo.");
    } finally {
      setGerando("");
    }
  }

  return (
    <div className="card card-compacto">
      <h2>Relatório de gestão</h2>
      <p>
        Escolha o período e baixe o resumo do seu negócio: vendas por item, gastos por tipo, equipamento e funcionário,
        contas a receber e muito mais. A <strong>planilha (Excel)</strong> traz todos os lançamentos; o <strong>relatório (PDF)</strong> é um
        resumo bonito para ler ou imprimir.
      </p>
      <div style={{ maxWidth: 360 }}>
        <Campo rotulo="Período" dica="Para uma cópia de segurança completa, escolha “Todo o período”.">
          <select className="input" value={periodo} onChange={(e) => setPeriodo(e.target.value)} disabled={!!gerando}>
            {PERIODOS_GESTAO.map((p) => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}
          </select>
        </Campo>
      </div>
      <Mensagem tipo="sucesso" onFechar={() => setAviso("")}>{aviso}</Mensagem>
      <Mensagem tipo="erro" onFechar={() => setErro("")}>{erro}</Mensagem>
      <div className="acoes">
        <button type="button" className="btn btn-primario" disabled={!!gerando} onClick={() => baixar("planilha")}>
          <Icone nome="entrada" tamanho={22} /> {gerando === "planilha" ? "Gerando planilha…" : "Baixar planilha (Excel)"}
        </button>
        <button type="button" className="btn" disabled={!!gerando} onClick={() => baixar("pdf")}>
          <Icone nome="imprimir" tamanho={22} /> {gerando === "pdf" ? "Gerando relatório…" : "Baixar relatório (PDF)"}
        </button>
      </div>
    </div>
  );
}
