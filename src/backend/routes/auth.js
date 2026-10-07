import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { query } from "../db/index.js";

const router = Router();

// Task: Implementar endpoint de autenticação no back-end
router.post("/login", async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: "E-mail e senha são obrigatórios." });
  }

  try {
    const resultado = await query("SELECT * FROM usuarios WHERE email = $1", [email]);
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

// Task: Implementar hash de senha no cadastro/login
// (endpoint de cadastro de comerciante — necessário existir antes do login funcionar de fato)
router.post("/cadastro", async (req, res) => {
  const { nome, email, senha, telefone } = req.body;

  if (!nome || !email || !senha) {
    return res.status(400).json({ erro: "Nome, e-mail e senha são obrigatórios." });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const resultado = await query(
      "INSERT INTO usuarios (nome, email, senha_hash, telefone) VALUES ($1, $2, $3, $4) RETURNING id, nome, email",
      [nome, email, senhaHash, telefone || null]
    );
    return res.status(201).json(resultado.rows[0]);
  } catch (err) {
    if (err.code === "23505") { // violação de UNIQUE (email já existe)
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }
    console.error(err);
    return res.status(500).json({ erro: "Erro interno ao cadastrar usuário." });
  }
});

export default router;
