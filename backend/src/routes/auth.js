import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { query } from "../db/index.js";

const router = Router();

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// RF08 — Login do comerciante
router.post("/login", async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: "E-mail e senha são obrigatórios." });
  }

  try {
    const resultado = await query(
      "SELECT * FROM usuarios WHERE lower(email) = lower($1)",
      [String(email).trim()]
    );
    const usuario = resultado.rows[0];

    // Mensagem genérica de propósito: não revelar se o erro foi no e-mail ou na senha
    if (!usuario) {
      return res.status(401).json({ erro: "E-mail ou senha inválidos." });
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);
    if (!senhaCorreta) {
      return res.status(401).json({ erro: "E-mail ou senha inválidos." });
    }

    const token = jwt.sign({ usuarioId: usuario.id }, process.env.JWT_SECRET, {
      expiresIn: "8h"
    });

    return res.json({ token, nome: usuario.nome });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao processar login." });
  }
});

// Cadastro do comerciante (senha armazenada somente como hash)
router.post("/cadastro", async (req, res) => {
  const { nome, email, senha, telefone } = req.body;

  if (!nome || !email || !senha || !telefone) {
    return res.status(400).json({ erro: "Nome, e-mail, telefone e senha são obrigatórios." });
  }
  if (!REGEX_EMAIL.test(String(email).trim())) {
    return res.status(400).json({ erro: "E-mail inválido." });
  }
  if (String(senha).length < 6) {
    return res.status(400).json({ erro: "A senha deve ter pelo menos 6 caracteres." });
  }

  // O telefone é o número que recebe os pedidos do catálogo via WhatsApp.
  // Guardamos só os dígitos (DDD + número).
  const telefoneDigitos = String(telefone).replace(/\D/g, "");
  if (telefoneDigitos.length < 10 || telefoneDigitos.length > 13) {
    return res.status(400).json({ erro: "Telefone inválido. Informe DDD + número." });
  }

  try {
    const emailLimpo = String(email).trim().toLowerCase();

    const existente = await query("SELECT id FROM usuarios WHERE lower(email) = $1", [emailLimpo]);
    if (existente.rows.length > 0) {
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const resultado = await query(
      "INSERT INTO usuarios (nome, email, senha_hash, telefone) VALUES ($1, $2, $3, $4) RETURNING id, nome, email",
      [String(nome).trim(), emailLimpo, senhaHash, telefoneDigitos]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar usuário." });
  }
});

export default router;
