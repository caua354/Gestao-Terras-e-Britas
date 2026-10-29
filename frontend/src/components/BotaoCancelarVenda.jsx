import { useState } from "react";
import Confirmar from "./Confirmar";
import Icone from "./Icone";
import { cancelarVenda } from "../services/vendas";
import { moeda } from "../utils/formatar";

// Cancela uma venda (só quando ainda não há pagamentos) e devolve o estoque
export default function BotaoCancelarVenda({ venda, onFeito, onErro }) {
  const [aberto, setAberto] = useState(false);

  if (venda.status === "cancelado" || Number(venda.total_pago) > 0) return null;

  async function confirmar() {
    setAberto(false);
    try {
      await cancelarVenda(venda.id);
      onFeito(`Venda #${venda.id} cancelada. O estoque foi devolvido.`);
    } catch (err) {
      onErro(err.message);
    }
  }

  return (
    <>
      <button type="button" className="btn btn-pequeno btn-perigo" onClick={() => setAberto(true)}>
        <Icone nome="fechar" tamanho={18} /> Cancelar venda
      </button>
      <Confirmar
        aberto={aberto}
        perigo
        titulo={`Cancelar a venda #${venda.id}?`}
        texto={`Venda de ${moeda(venda.valor_total)} para ${venda.cliente_nome}. Os materiais voltam para o estoque e a venda deixa de contar nos totais. Esta ação não pode ser desfeita.`}
        rotuloConfirmar="Sim, cancelar a venda"
        onConfirmar={confirmar}
        onCancelar={() => setAberto(false)}
      />
    </>
  );
}
