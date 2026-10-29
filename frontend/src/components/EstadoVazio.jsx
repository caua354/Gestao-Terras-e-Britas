import Icone from "./Icone";

// Quando não há nada para mostrar, explica o que fazer em seguida (em vez de uma tela em branco)
export default function EstadoVazio({ icone = "info", titulo, texto, children }) {
  return (
    <div className="estado-vazio">
      <Icone nome={icone} tamanho={40} />
      <strong>{titulo}</strong>
      {texto && <p>{texto}</p>}
      {children}
    </div>
  );
}
