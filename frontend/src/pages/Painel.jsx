import { useNavigate, Link } from "react-router-dom";
import AlertaEstoque from "../components/AlertaEstoque";

export default function Painel() {
  const navigate = useNavigate();
  const nome = localStorage.getItem("sgcc_nome");

  function sair() {
    localStorage.removeItem("sgcc_token");
    localStorage.removeItem("sgcc_nome");
    navigate("/login");
  }

  return (
    <div style={{ padding: "32px" }}>
      <h1>Painel interno</h1>
      <p>Bem-vindo(a), {nome}!</p>

      <AlertaEstoque />

      <nav style={{ marginBottom: "24px", display: "flex", gap: "16px" }}>
        <Link to="/produtos">Produtos</Link>
        <Link to="/clientes">Clientes</Link>
        <Link to="/vendas">Vendas</Link>
      </nav>

      <button onClick={sair}>Sair</button>
    </div>
  );
}
