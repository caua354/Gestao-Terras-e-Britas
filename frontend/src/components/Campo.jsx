// Campo de formulário padrão: rótulo em cima, campo no meio, dica/erro embaixo.
// Usar sempre este componente mantém tudo alinhado e com o mesmo comportamento.
export default function Campo({ rotulo, obrigatorio = false, dica, erro, sufixo, children }) {
  return (
    <label className="campo">
      <span className="campo-rotulo">
        {rotulo}
        {obrigatorio && <span className="campo-obrig" title="Preenchimento obrigatório"> *</span>}
      </span>
      <span className="campo-entrada">
        {children}
        {sufixo && <span className="campo-sufixo">{sufixo}</span>}
      </span>
      {erro ? <small className="campo-erro">{erro}</small> : dica ? <small className="dica">{dica}</small> : null}
    </label>
  );
}
