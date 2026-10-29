import { useEffect, useRef } from "react";
import Icone from "./Icone";

// Janela de confirmação para ações que não têm volta (excluir, cancelar venda…).
// Esc fecha, o foco começa no botão seguro ("Voltar") e o texto explica o que vai acontecer.
export default function Confirmar({ aberto, titulo, texto, rotuloConfirmar = "Confirmar", perigo = false, onConfirmar, onCancelar }) {
  const botaoVoltar = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    botaoVoltar.current?.focus();
    function aoTeclar(e) {
      if (e.key === "Escape") onCancelar();
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto, onCancelar]);

  if (!aberto) return null;

  return (
    <div className="modal-fundo" onClick={onCancelar}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-titulo" onClick={(e) => e.stopPropagation()}>
        <div className="modal-icone" data-perigo={perigo}>
          <Icone nome={perigo ? "alerta" : "info"} tamanho={30} />
        </div>
        <h2 id="modal-titulo">{titulo}</h2>
        <p>{texto}</p>
        <div className="acoes acoes-centro">
          <button type="button" ref={botaoVoltar} className="btn" onClick={onCancelar}>Voltar</button>
          <button type="button" className={perigo ? "btn btn-perigo-cheio" : "btn btn-primario"} onClick={onConfirmar}>
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
