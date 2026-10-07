import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../services/auth";

// Task: Criar tela de login (front-end)
export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!email || !senha) {
      setErro("Preencha e-mail e senha.");
      return;
    }

    setCarregando(true);
    try {
      const { token, nome } = await login(email, senha);
      localStorage.setItem("sgcc_token", token);
      localStorage.setItem("sgcc_nome", nome);
      navigate("/painel");
    } catch (err) {
      setErro(err.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div style={estilos.container}>
      <form onSubmit={handleSubmit} style={estilos.form}>
        <h1 style={estilos.titulo}>SGCC</h1>
        <p style={estilos.subtitulo}>Entrar no painel do comerciante</p>

        <label style={estilos.label}>
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={estilos.input}
            autoComplete="username"
          />
        </label>

        <label style={estilos.label}>
          Senha
          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            style={estilos.input}
            autoComplete="current-password"
          />
        </label>

        {erro && <p style={estilos.erro}>{erro}</p>}

        <button type="submit" disabled={carregando} style={estilos.botao}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </div>
  );
}

const estilos = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4f6f8",
    padding: "16px"
  },
  form: {
    backgroundColor: "#fff",
    padding: "32px",
    borderRadius: "8px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
    width: "100%",
    maxWidth: "360px"
  },
  titulo: { margin: 0, fontSize: "28px", color: "#1F4E5F" },
  subtitulo: { marginTop: "4px", marginBottom: "24px", color: "#555" },
  label: { display: "block", marginBottom: "16px", fontSize: "14px", color: "#333" },
  input: {
    display: "block",
    width: "100%",
    padding: "10px",
    marginTop: "6px",
    border: "1px solid #ccc",
    borderRadius: "4px",
    fontSize: "16px",
    boxSizing: "border-box"
  },
  botao: {
    width: "100%",
    padding: "12px",
    backgroundColor: "#1F4E5F",
    color: "#fff",
    border: "none",
    borderRadius: "4px",
    fontSize: "16px",
    cursor: "pointer"
  },
  erro: { color: "#C0392B", fontSize: "14px", marginBottom: "12px" }
};
