import { empresa } from "../empresa";
import Marca from "./Marca";
import Icone from "./Icone";

// Moldura das telas de login e cadastro
export default function AuthLayout({ children }) {
  return (
    <div className="auth-tela">
      <div className="faixa" aria-hidden="true" />
      <div className="auth-pagina">
        <div className="auth-marca">
          <Marca claro grande />
          <p>{empresa.slogan}</p>
        </div>
        {children}
        <p className="auth-contato">
          <Icone nome="whatsapp" tamanho={18} /> {empresa.telefone}
          <br />
          {empresa.endereco}
        </p>
      </div>
    </div>
  );
}
