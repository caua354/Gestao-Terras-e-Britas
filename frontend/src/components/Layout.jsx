import { NavLink, useNavigate } from "react-router-dom";
import { limparSessao } from "../services/api";
import Marca from "./Marca";
import Icone from "./Icone";

// Menu ordenado do que se usa mais (vender, cobrar) para o que se usa menos (ajuda)
const ITENS_MENU = [
  { to: "/painel", icone: "painel", rotulo: "Painel" },
  { to: "/vendas", icone: "vendas", rotulo: "Vender" },
  { to: "/propostas", icone: "proposta", rotulo: "Propostas" },
  { to: "/clientes", icone: "clientes", rotulo: "Clientes" },
  { to: "/financeiro", icone: "financeiro", rotulo: "Faturamento" },
  { to: "/cadastros", icone: "cadastro", rotulo: "Frota e recursos" },
  { to: "/estoque", icone: "estoque", rotulo: "Estoque" },
  { to: "/produtos", icone: "itens", rotulo: "Catálogo de vendas" },
  { to: "/relatorios", icone: "relatorios", rotulo: "Relatórios" },
  { to: "/historico", icone: "historico", rotulo: "Histórico" },
  { to: "/ajuda", icone: "ajuda", rotulo: "Ajuda" }
];

// Estrutura comum das telas internas: menu lateral (em cima no celular) + conteúdo
export default function Layout({ children }) {
  const navigate = useNavigate();
  const nome = localStorage.getItem("sgcc_nome");

  function sair() {
    limparSessao();
    navigate("/login");
  }

  return (
    <div className="app">
      <aside className="menu">
        <div className="faixa" aria-hidden="true" />
        <div className="menu-marca">
          <Marca claro />
        </div>
        <nav className="menu-lista" aria-label="Menu principal">
          {ITENS_MENU.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? "menu-link ativo" : "menu-link")}>
              <Icone nome={item.icone} tamanho={26} />
              <span>{item.rotulo}</span>
            </NavLink>
          ))}
        </nav>
        <div className="menu-rodape">
          <span className="menu-usuario" title={nome}>{nome}</span>
          <button type="button" className="menu-sair" onClick={sair}>
            <Icone nome="sair" tamanho={20} />
            <span>Sair</span>
          </button>
        </div>
      </aside>
      <main className="conteudo">{children}</main>
    </div>
  );
}
