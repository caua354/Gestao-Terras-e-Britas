import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import AlertaEstoque from "../components/AlertaEstoque";
import { obterMeuId } from "../services/catalogo";

export default function Painel() {
  const navigate = useNavigate();
  const nome = localStorage.getItem("sgcc_nome");
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    obterMeuId()
      .then((id) => setLinkCatalogo(`${window.location.origin}/catalogo/${id}`))
      .catch(() => {});
  }, []);

  function sair() {
    localStorage.removeItem("sgcc_token");
    localStorage.removeItem("sgcc_nome");
    navigate("/login");
  }

  async function copiarLink() {
    await navigator.clipboard.writeText(linkCatalogo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div style={{ padding: "32px" }}>
      <h1>Painel interno</h1>
      <p>Bem-vindo(a), {nome}!</p>

      <AlertaEstoque />

      {linkCatalogo && (
        <div style={{ backgroundColor: "#EAF2F8", padding: "12px", borderRadius: "6px", marginBottom: "24px" }}>
          <p style={{ margin: "0 0 8px" }}>Link do seu catálogo digital (compartilhe com os clientes):</p>
          <code style={{ display: "block", marginBottom: "8px", wordBreak: "break-all" }}>{linkCatalogo}</code>
          <button onClick={copiarLink}>{copiado ? "Copiado!" : "Copiar link"}</button>
        </div>
      )}

      <nav style={{ marginBottom: "24px", display: "flex", gap: "16px" }}>
        <Link to="/produtos">Produtos</Link>
        <Link to="/clientes">Clientes</Link>
        <Link to="/vendas">Vendas</Link>
      </nav>

      <button onClick={sair}>Sair</button>
    </div>
  );
}
