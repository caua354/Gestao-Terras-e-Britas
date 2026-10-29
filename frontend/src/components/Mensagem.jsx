import Icone from "./Icone";

// Mensagem de aviso: sempre com ícone + texto (nunca só cor) e com role adequado para leitores de tela
export default function Mensagem({ tipo = "info", children, onFechar }) {
  if (!children) return null;
  const icone = tipo === "erro" ? "alerta" : tipo === "sucesso" ? "check" : tipo === "aviso" ? "alerta" : "info";
  return (
    <div className={`mensagem mensagem-${tipo}`} role={tipo === "erro" ? "alert" : "status"}>
      <Icone nome={icone} tamanho={22} />
      <div className="mensagem-texto">{children}</div>
      {onFechar && (
        <button type="button" className="mensagem-fechar" onClick={onFechar} aria-label="Fechar aviso">
          <Icone nome="fechar" tamanho={18} />
        </button>
      )}
    </div>
  );
}
