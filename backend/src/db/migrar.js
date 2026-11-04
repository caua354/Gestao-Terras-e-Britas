import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pool } from "./index.js";

// Tabelas base (migrations/001_init.sql). Em um banco novo (ex.: recém-criado no Render) elas ainda não existem.
const SQL_INICIAL = readFileSync(fileURLToPath(new URL("../../migrations/001_init.sql", import.meta.url)), "utf8");

// Passos simples e seguros para rodar várias vezes (IF NOT EXISTS).
// Equivalem a migrations/002 e 003; ficam aqui para o banco se atualizar sozinho quando a API inicia.
const PASSOS = [
  "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS unidade VARCHAR(10) NOT NULL DEFAULT 'un'",
  "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS tipo VARCHAR(10) NOT NULL DEFAULT 'material'",
  "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS controla_estoque BOOLEAN NOT NULL DEFAULT TRUE",
  "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE",
  "ALTER TABLE produtos ADD COLUMN IF NOT EXISTS capacidade NUMERIC(12,2)",
  "ALTER TABLE vendas ADD COLUMN IF NOT EXISTS data_vencimento DATE",
  "ALTER TABLE vendas ADD COLUMN IF NOT EXISTS local_entrega VARCHAR(200)",
  "ALTER TABLE vendas ADD COLUMN IF NOT EXISTS observacao TEXT",
  "ALTER TABLE pagamentos ADD COLUMN IF NOT EXISTS forma_pagamento VARCHAR(15)",
  "ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cpf_cnpj VARCHAR(18)",
  "CREATE INDEX IF NOT EXISTS idx_vendas_usuario_data ON vendas(usuario_id, data_venda)",
  // A empresa não vende por saco: itens antigos nessa unidade passam para "un"
  "UPDATE produtos SET unidade = 'un' WHERE unidade = 'saco'"
];

// Colunas que eram INTEGER e precisam aceitar casas decimais (ex.: 6,5 m³)
const PARA_DECIMAL = [
  ["produtos", "quantidade_estoque"],
  ["produtos", "estoque_minimo"],
  ["itens_venda", "quantidade"]
];

export async function migrar() {
  await pool.query(SQL_INICIAL); // idempotente: só cria o que ainda não existe
  for (const passo of PASSOS) {
    await pool.query(passo);
  }
  for (const [tabela, coluna] of PARA_DECIMAL) {
    const { rows } = await pool.query(
      "SELECT data_type FROM information_schema.columns WHERE table_name = $1 AND column_name = $2",
      [tabela, coluna]
    );
    if (rows[0] && rows[0].data_type === "integer") {
      await pool.query(`ALTER TABLE ${tabela} ALTER COLUMN ${coluna} TYPE NUMERIC(12,2)`);
    }
  }
}
