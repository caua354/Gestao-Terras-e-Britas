import { useState } from "react";
import Icone from "./Icone";
import { baixarPlanilhaBackup } from "../services/backup";

// Botão "Baixar planilha": salva no computador um .xlsx com tudo o que foi vendido e gasto (backup manual).
// aoSucesso / aoErro: quem usa o botão decide onde mostrar os avisos.
export default function BotaoBackup({ aoSucesso, aoErro, primario = false }) {
  const [baixando, setBaixando] = useState(false);

  async function baixar() {
    setBaixando(true);
    aoErro?.("");
    try {
      await baixarPlanilhaBackup();
      aoSucesso?.("Planilha baixada. Guarde o arquivo em um lugar seguro (computador, pen drive ou Google Drive).");
    } catch (err) {
      aoErro?.(err.message);
    } finally {
      setBaixando(false);
    }
  }

  return (
    <button type="button" className={`btn btn-pequeno ${primario ? "btn-primario" : ""}`} onClick={baixar} disabled={baixando}>
      <Icone nome="entrada" tamanho={20} /> {baixando ? "Gerando planilha…" : "Baixar planilha (backup)"}
    </button>
  );
}
