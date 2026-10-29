import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { cadastrar, login } from "../services/auth";
import { mascaraTelefone } from "../utils/formatar";
import AuthLayout from "../components/AuthLayout";
import Campo from "../components/Campo";
import Mensagem from "../components/Mensagem";

export default function Cadastro() {
  const [form, setForm] = useState({ nome: "", email: "", telefone: "", senha: "" });
  const [verSenha, setVerSenha] = useState(false);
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
      setErro("Preencha todos os campos para criar a conta.");
      return;
    }
    if (form.senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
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
        <p className="subtitulo">Cadastre quem vai usar o painel e o catálogo</p>

        <div className="form-grid">
          <Campo rotulo="Seu nome ou nome da empresa" obrigatorio>
            <input className="input" value={form.nome} onChange={(e) => atualizar("nome", e.target.value)} />
          </Campo>
          <Campo rotulo="E-mail" obrigatorio>
            <input type="email" className="input" value={form.email} onChange={(e) => atualizar("email", e.target.value)} autoComplete="username" />
          </Campo>
          <Campo rotulo="WhatsApp (com DDD)" obrigatorio dica="É o número que recebe os pedidos feitos pelo catálogo.">
            <input className="input" inputMode="tel" value={form.telefone} onChange={(e) => atualizar("telefone", mascaraTelefone(e.target.value))} placeholder="(61) 99999-9999" />
          </Campo>
          <Campo rotulo="Senha" obrigatorio dica="Mínimo de 6 caracteres.">
            <input type={verSenha ? "text" : "password"} className="input" value={form.senha} onChange={(e) => atualizar("senha", e.target.value)} autoComplete="new-password" />
          </Campo>
          <label className="mostrar-senha">
            <input type="checkbox" checked={verSenha} onChange={(e) => setVerSenha(e.target.checked)} />
            Mostrar a senha
          </label>
        </div>

        {erro && <Mensagem tipo="erro">{erro}</Mensagem>}

        <button type="submit" className="btn btn-primario btn-bloco" disabled={carregando}>
          {carregando ? "Criando conta…" : "Criar conta"}
        </button>

        <p className="auth-rodape">
          Já tem conta? <Link to="/login" className="link-forte">Entrar</Link>
        </p>
      </form>
    </AuthLayout>
  );
}
