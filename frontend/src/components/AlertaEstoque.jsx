import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listarProdutos } from "../services/produtos";
import { quantidadeComUnidade } from "../utils/formatar";
import Icone from "./Icone";

// RF09 — Alerta de estoque baixo, exibido no painel
export default function AlertaEstoque() {
  const [baixos, setBaixos] = useState([]);

  useEffect(() => {
    listarProdutos()
      .then((produtos) => setBaixos(produtos.filter((p) => p.estoque_baixo)))
      .catch(() => {}); // é só um aviso: falha silenciosa é aceitável
  }, []);

  if (baixos.length === 0) return null;

  return (
    <div className="mensagem mensagem-aviso" role="status">
      <Icone nome="alerta" tamanho={26} />
      <div className="mensagem-texto">
        <strong>Atenção: {baixos.length === 1 ? "1 material está acabando" : `${baixos.length} materiais estão acabando`}</strong>
        <ul className="lista-simples">
          {baixos.map((p) => (
            <li key={p.id}>
              {p.nome}: restam <strong>{quantidadeComUnidade(p.quantidade_estoque, p.unidade)}</strong>
            </li>
          ))}
        </ul>
        <Link to="/estoque" className="link-forte">Ver estoque e repor</Link>
      </div>
    </div>
  );
}
