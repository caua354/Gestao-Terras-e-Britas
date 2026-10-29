import { empresa } from "../empresa";
import Marca from "./Marca";

// Moldura das telas de login e cadastro
export default function AuthLayout({ children }) {
  return (
    <div className="auth-tela">
      <div className="faixa" aria-hidden="true" />
      <div className="auth-pagina">
        <div className="auth-marca">
          <Marca claro />
          <p>{empresa.slogan}</p>
        </div>
        {children}
        <p className="auth-contato">
          {empresa.endereco}
          <br />
          WhatsApp {empresa.telefone}
        </p>
      </div>
    </div>
  );
}
