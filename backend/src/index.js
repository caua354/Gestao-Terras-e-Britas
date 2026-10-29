import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import catalogoRoutes from "./routes/catalogo.js";
import produtosRoutes from "./routes/produtos.js";
import clientesRoutes from "./routes/clientes.js";
import vendasRoutes from "./routes/vendas.js";
import pagamentosRoutes from "./routes/pagamentos.js";
import { autenticar } from "./middleware/autenticar.js";
import { pool } from "./db/index.js";

dotenv.config();

// Falhar cedo, com mensagem clara nos logs, se faltar configuração essencial
for (const variavel of ["DATABASE_URL", "JWT_SECRET"]) {
  if (!process.env[variavel]) {
    console.error(`Variável de ambiente obrigatória não definida: ${variavel}`);
    process.exit(1);
  }
}

const app = express();

// CORS: aceita uma ou várias origens separadas por vírgula (ex.: local + produção)
const origensPermitidas = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Sem origem (curl, health check) ou lista vazia: libera
      if (!origin || origensPermitidas.length === 0 || origensPermitidas.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    }
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ servico: "SGCC API", status: "ok" });
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Rotas PÚBLICAS primeiro (nenhuma delas usa `router.use(autenticar)`)
app.use("/", authRoutes);
app.use("/", catalogoRoutes);

// Rotas PROTEGIDAS depois — cada uma exige login internamente
app.use("/", produtosRoutes);
app.use("/", clientesRoutes);
app.use("/", vendasRoutes);
app.use("/", pagamentosRoutes);

// Usado pelo front-end para descobrir o ID do comerciante logado (link do catálogo)
app.get("/me", autenticar, (req, res) => {
  res.json({ usuarioId: req.usuarioId });
});

// Rota inexistente
app.use((req, res) => {
  res.status(404).json({ erro: "Rota não encontrada." });
});

// Erro inesperado
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ erro: "Erro interno do servidor." });
});

// Prepara o banco antes de aceitar requisições: garante a coluna de unidade de medida
// (equivale a migrations/002_unidade_medida.sql e é seguro rodar várias vezes)
async function iniciar() {
  try {
    await pool.query("ALTER TABLE produtos ADD COLUMN IF NOT EXISTS unidade VARCHAR(10) NOT NULL DEFAULT 'un'");
  } catch (err) {
    console.error("Não foi possível preparar o banco de dados (coluna 'unidade'):", err.message);
    process.exit(1);
  }
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`SGCC API rodando na porta ${PORT}`);
  });
}

iniciar();
