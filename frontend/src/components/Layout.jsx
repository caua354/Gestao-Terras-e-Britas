import { NavLink, useNavigate } from "react-router-dom";
import { limparSessao } from "../services/api";
import Marca from "./Marca";

// Estrutura comum das telas internas: faixa de segurança + barra de navegação + conteúdo
export default function Layout({ children }) {
  const navigate = useNavigate();

  function sair() {
    limparSessao();
    navigate("/login");
  }

  const classe = ({ isActive }) => (isActive ? "ativo" : "");

  return (
    <>
      <div className="faixa" aria-hidden="true" />
      <nav className="navbar">
        <span className="marca"><Marca claro /></span>
        <NavLink to="/painel" className={classe}>Painel</NavLink>
        <NavLink to="/produtos" className={classe}>Materiais</NavLink>
        <NavLink to="/clientes" className={classe}>Clientes</NavLink>
        <NavLink to="/vendas" className={classe}>Vendas</NavLink>
        <NavLink to="/historico" className={classe}>Histórico</NavLink>
        <button className="btn btn-pequeno sair" onClick={sair}>Sair</button>
      </nav>
      <main className="container">{children}</main>
    </>
  );
}
