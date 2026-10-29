import Icone from "./Icone";

// Título padrão de todas as telas: ícone + título + explicação curta + ações à direita
export default function CabecalhoPagina({ icone, titulo, subtitulo, children }) {
  return (
    <header className="pagina-cabecalho">
      <div className="pagina-titulo">
        {icone && (
          <span className="pagina-icone" aria-hidden="true">
            <Icone nome={icone} tamanho={30} />
          </span>
        )}
        <div>
          <h1>{titulo}</h1>
          {subtitulo && <p className="subtitulo">{subtitulo}</p>}
        </div>
      </div>
      {children && <div className="pagina-acoes">{children}</div>}
    </header>
  );
}
