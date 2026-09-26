import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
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

app.use("/", authRoutes);
app.use("/", produtosRoutes);
app.use("/", clientesRoutes);
app.use("/", vendasRoutes);
app.use("/", pagamentosRoutes);

app.get("/painel/teste", autenticar, (req, res) => {
  res.json({ mensagem: `Olá, usuário ${req.usuarioId}! Rota protegida funcionando.` });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`SGCC API rodando na porta ${PORT}`);
});
