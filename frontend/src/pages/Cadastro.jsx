import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cadastrar, login } from "../services/auth";
import AuthLayout from "../components/AuthLayout";

export default function Cadastro() {
  const [form, setForm] = useState({ nome: "", email: "", telefone: "", senha: "" });
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const navigate = useNavigate();

  function atualizar(campo, valor) {
    setForm({ ...form, [campo]: valor });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");

    if (!form.nome || !form.email || !form.telefone || !form.senha) {
      setErro("Preencha todos os campos.");
      return;
    }
    if (form.senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setCarregando(true);
    try {
      await cadastrar(form);
      // Já entra direto no painel depois de cadastrar
      const { token, nome } = await login(form.email, form.senha);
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
        <h1>Criar conta</h1>
        <p className="subtitulo">Cadastre o seu comércio para usar o painel e o catálogo</p>

        <div style={{ display: "grid", gap: "14px", marginBottom: "14px" }}>
          <label className="campo">
            Seu nome ou nome da loja
            <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} />
          </label>
          <label className="campo">
            E-mail
            <input type="email" className="input" value={form.email} onChange={(e) => atualizar("email", e.target.value)} autoComplete="username" />
          </label>
          <label className="campo">
            WhatsApp (com DDD) <span className="dica">— é o número que recebe os pedidos do catálogo</span>
            <input className="input" value={form.telefone} onChange={(e) => atualizar("telefone", e.target.value)} placeholder="(61) 99999-9999" />
          </label>
          <label className="campo">
            Senha <span className="dica">— mínimo 6 caracteres</span>
            <input type="password" className="input" value={form.senha} onChange={(e) => atualizar("senha", e.target.value)} autoComplete="new-password" />
          </label>
        </div>

        {erro && <div className="msg-erro">{erro}</div>}

        <button type="submit" className="btn btn-primario btn-bloco" disabled={carregando}>
          {carregando ? "Cadastrando..." : "Criar conta"}
        </button>

        <p className="auth-rodape">
          Já tem conta? <Link to="/login">Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
