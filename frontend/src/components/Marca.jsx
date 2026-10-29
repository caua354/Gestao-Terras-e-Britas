import { useState } from "react";
import { empresa } from "../empresa";

// Logo da empresa. Usa /logo.png (pasta public); se o arquivo não existir, mostra o nome em texto.
export default function Marca({ claro = false }) {
  const [semLogo, setSemLogo] = useState(false);

  if (!semLogo) {
    return (
      <img
        className="marca-logo"
        src={empresa.logo}
        alt={empresa.nomeCompleto}
        onError={() => setSemLogo(true)}
      />
    );
  }
  return (
    <span className={claro ? "marca-texto marca-claro" : "marca-texto"}>
      <b>Terras</b> e <b>Britas</b>
    </span>
  );
}
