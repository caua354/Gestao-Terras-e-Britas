import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import AlertaEstoque from "../components/AlertaEstoque";
import { obterMeuId } from "../services/auth";
import { copiarTexto } from "../utils/formatar";

export default function Painel() {
  const nome = localStorage.getItem("sgcc_nome");
  const [linkCatalogo, setLinkCatalogo] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    obterMeuId()
      .then((id) => setLinkCatalogo(`${window.location.origin}/catalogo/${id}`))
      .catch(() => {});
  }, []);

  async function copiarLink() {
    const ok = await copiarTexto(linkCatalogo);
    if (!ok) {
      window.prompt("Copie o link abaixo:", linkCatalogo);
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <Layout>
      <h1>Olá, {nome}!</h1>
      <p className="subtitulo">Resumo do seu comércio</p>

      <AlertaEstoque />

      {linkCatalogo && (
        <div className="caixa-link">
          <strong>Seu catálogo digital</strong> — compartilhe este link com seus clientes:
          <code>{linkCatalogo}</code>
          <div className="acoes">
            <button className="btn btn-primario btn-pequeno" onClick={copiarLink}>
              {copiado ? "Copiado!" : "Copiar link"}
            </button>
            <a className="btn btn-pequeno" href={linkCatalogo} target="_blank" rel="noreferrer">
              Abrir catálogo
            </a>
          </div>
        </div>
      )}

      <div className="atalhos">
        <Link to="/produtos" className="atalho"><strong>Produtos</strong><span>Cadastre e controle o estoque</span></Link>
        <Link to="/clientes" className="atalho"><strong>Clientes</strong><span>Saldo devedor e cobrança</span></Link>
        <Link to="/vendas" className="atalho"><strong>Vendas</strong><span>Registre vendas à vista ou fiadas</span></Link>
        <Link to="/historico" className="atalho"><strong>Histórico</strong><span>Consulte vendas por cliente e período</span></Link>
      </div>
    </Layout>
  );
}
