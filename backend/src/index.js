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

dotenv.config();

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Rotas PÚBLICAS primeiro (nenhuma delas tem `router.use(autenticar)`)
app.use("/", authRoutes);
app.use("/", catalogoRoutes);

// Rotas PROTEGIDAS depois — cada uma tem `router.use(autenticar)` internamente,
// então a ordem entre elas não importa, mas todas precisam vir DEPOIS das públicas.
app.use("/", produtosRoutes);
app.use("/", clientesRoutes);
app.use("/", vendasRoutes);
app.use("/", pagamentosRoutes);

// Usado pelo front-end para descobrir o próprio ID (e montar o link do catálogo)
app.get("/me", autenticar, (req, res) => {
  res.json({ usuarioId: req.usuarioId });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`SGCC API rodando na porta ${PORT}`);
});