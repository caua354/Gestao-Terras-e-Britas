import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import catalogoRoutes from "./routes/catalogo.js";
import produtosRoutes from "./routes/produtos.js";
import clientesRoutes from "./routes/clientes.js";
import vendasRoutes from "./routes/vendas.js";
import pagamentosRoutes from "./routes/pagamentos.js";
import relatoriosRoutes from "./routes/relatorios.js";
import despesasRoutes from "./routes/despesas.js";
import financeiroRoutes from "./routes/financeiro.js";
import propostasRoutes from "./routes/propostas.js";
import cadastrosRoutes from "./routes/cadastros.js";
import backupRoutes from "./routes/backup.js";
import { autenticar } from "./middleware/autenticar.js";
import { migrar } from "./db/migrar.js";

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

// Na DigitalOcean o back-end fica em um endereço como https://seu-app.ondigitalocean.app/api.
// A plataforma normalmente remove o "/api" antes de chegar aqui; se não remover, removemos nós.
app.use((req, res, next) => {
  if (req.url === "/api" || req.url.startsWith("/api/") || req.url.startsWith("/api?")) {
    req.url = req.url.slice(4) || "/";
  }
  next();
});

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
app.use("/", relatoriosRoutes);
app.use("/", despesasRoutes);
app.use("/", financeiroRoutes);
app.use("/", propostasRoutes);
app.use("/", cadastrosRoutes);
app.use("/", backupRoutes);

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

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Prepara o banco antes de aceitar requisições: aplica as colunas novas
// (equivale a migrations/002 e 003 e é seguro rodar várias vezes).
// Tenta algumas vezes porque bancos gratuitos (Neon) podem demorar a "acordar".
async function prepararBanco() {
  const TENTATIVAS = 5;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      await migrar();
      return;
    } catch (err) {
      console.error(
        `Falha ao preparar o banco (tentativa ${tentativa} de ${TENTATIVAS}):`,
        err.code || "",
        err.message || "",
        err.errors || ""
      );
      if (tentativa === TENTATIVAS) {
        console.error("Verifique a DATABASE_URL no .env e se o banco no Neon está ativo.");
        process.exit(1);
      }
      await esperar(3000);
    }
  }
}

async function iniciar() {
  await prepararBanco();
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`SGCC API rodando na porta ${PORT}`);
  });
}

iniciar();
