import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/auth";
import AuthLayout from "../components/AuthLayout";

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
    <AuthLayout>
      <form onSubmit={handleSubmit} className="card auth-card">
        <h1>Entrar</h1>
        <p className="subtitulo">Acesso ao painel de gestão</p>

        <div style={{ display: "grid", gap: "14px", marginBottom: "14px" }}>
          <label className="campo">
            E-mail
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </label>
          <label className="campo">
            Senha
            <input type="password" className="input" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
          </label>
        </div>

        {erro && <div className="msg-erro">{erro}</div>}

        <button type="submit" className="btn btn-primario btn-bloco" disabled={carregando}>
          {carregando ? "Entrando..." : "Entrar"}
        </button>

        <p className="auth-rodape">
          Ainda não tem conta? <Link to="/cadastro">Cadastre-se</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
