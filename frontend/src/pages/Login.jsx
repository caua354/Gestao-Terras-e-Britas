import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../services/auth";
import AuthLayout from "../components/AuthLayout";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";

export default function Login() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [verSenha, setVerSenha] = useState(false);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!email || !senha) {
      setErro("Preencha o e-mail e a senha para entrar.");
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

        <div className="form-grid">
          <Campo rotulo="E-mail">
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
          </Campo>
          <Campo rotulo="Senha">
            <input type={verSenha ? "text" : "password"} className="input" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
          </Campo>
          <label className="mostrar-senha">
            <input type="checkbox" checked={verSenha} onChange={(e) => setVerSenha(e.target.checked)} />
            Mostrar a senha
          </label>
        </div>

        {erro && <Mensagem tipo="erro">{erro}</Mensagem>}

        <button type="submit" className="btn btn-primario btn-bloco" disabled={carregando}>
          {carregando ? "Entrando…" : "Entrar"}
        </button>

        <p className="auth-rodape">
          Ainda não tem conta? <Link to="/cadastro" className="link-forte">Cadastre-se</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
