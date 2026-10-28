import { NavLink, useNavigate } from "react-router-dom";
import { limparSessao } from "../services/api";

// Estrutura comum das telas internas: barra de navegação + conteúdo
export default function Layout({ children }) {
  const navigate = useNavigate();

  function sair() {
    limparSessao();
    navigate("/login");
  }

  const classe = ({ isActive }) => (isActive ? "ativo" : "");

  return (
    <>
      <nav className="navbar">
        <span className="marca">SGCC</span>
        <NavLink to="/painel" className={classe}>Painel</NavLink>
        <NavLink to="/produtos" className={classe}>Produtos</NavLink>
        <NavLink to="/clientes" className={classe}>Clientes</NavLink>
        <NavLink to="/vendas" className={classe}>Vendas</NavLink>
        <NavLink to="/historico" className={classe}>Histórico</NavLink>
        <button className="btn btn-pequeno sair" onClick={sair}>Sair</button>
      </nav>
      <main className="container">{children}</main>
    </>
  );
}
