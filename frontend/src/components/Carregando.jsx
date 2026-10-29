// Indicador de carregamento: informa ao usuário que o sistema está trabalhando
export default function Carregando({ texto = "Carregando…" }) {
  return (
    <div className="carregando" role="status">
      <span className="carregando-roda" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
