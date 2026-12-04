import { useState } from "react";
import { empresa } from "../empresa";

// Marca da empresa: símbolo (public/logo.png) + nome em destaque, sempre em texto.
// Se o arquivo do símbolo não existir, mostra só o nome.
export default function Marca({ claro = false, grande = false }) {
  const [semLogo, setSemLogo] = useState(false);
  const classe = `marca${claro ? " marca-claro" : ""}${grande ? " marca-grande" : ""}`;
  return (
    <span className={classe}>
      {!semLogo && <img className="marca-simbolo" src={empresa.simbolo || empresa.logo} alt="" onError={() => setSemLogo(true)} />}
      <span className="marca-nome">
        <span className="marca-linha"><b>Terras</b> e <b>Britas</b></span>
        <span className="marca-sub">Terraplanagem</span>
      </span>
    </span>
  );
}
