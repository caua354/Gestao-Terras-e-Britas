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
  "ALTER TABLE clientes ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE",
  "CREATE INDEX IF NOT EXISTS idx_vendas_usuario_data ON vendas(usuario_id, data_venda)",
  // A empresa não vende por saco: itens antigos nessa unidade passam para "un"
  "UPDATE produtos SET unidade = 'un' WHERE unidade = 'saco'",
  // Material retirado em obra: a linha da venda não usa o estoque
  "ALTER TABLE itens_venda ADD COLUMN IF NOT EXISTS de_obra BOOLEAN NOT NULL DEFAULT FALSE",
  // Parcelas combinadas na venda a prazo
  `CREATE TABLE IF NOT EXISTS parcelas_venda (
     id SERIAL PRIMARY KEY,
     venda_id INTEGER NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
     numero INTEGER NOT NULL,
     valor NUMERIC(12,2) NOT NULL,
     vencimento DATE NOT NULL
   )`,
  "CREATE INDEX IF NOT EXISTS idx_parcelas_venda ON parcelas_venda(venda_id)",
  // Gastos da empresa
  `CREATE TABLE IF NOT EXISTS despesas (
     id SERIAL PRIMARY KEY,
     usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
     descricao VARCHAR(150) NOT NULL,
     categoria VARCHAR(20) NOT NULL DEFAULT 'outros',
     valor NUMERIC(12,2) NOT NULL CHECK (valor > 0),
     data_despesa DATE NOT NULL DEFAULT CURRENT_DATE,
     forma_pagamento VARCHAR(15),
     observacao TEXT,
     criado_em TIMESTAMP DEFAULT now()
   )`,
  "CREATE INDEX IF NOT EXISTS idx_despesas_usuario_data ON despesas(usuario_id, data_despesa)",
  // Propostas (orçamentos) para enviar ao cliente
  `CREATE TABLE IF NOT EXISTS propostas (
     id SERIAL PRIMARY KEY,
     usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
     cliente_id INTEGER REFERENCES clientes(id),
     cliente_nome VARCHAR(120) NOT NULL,
     cliente_telefone VARCHAR(20),
     titulo VARCHAR(150),
     itens JSONB NOT NULL DEFAULT '[]',
     valor_total NUMERIC(12,2) NOT NULL DEFAULT 0,
     validade DATE,
     condicoes TEXT,
     observacao TEXT,
     status VARCHAR(12) NOT NULL DEFAULT 'rascunho',
     criado_em TIMESTAMP DEFAULT now()
   )`,
  "CREATE INDEX IF NOT EXISTS idx_propostas_usuario ON propostas(usuario_id, criado_em)",
  // Proposta no formato de documento (modelo de locação/serviço, com assinaturas)
  "ALTER TABLE propostas ADD COLUMN IF NOT EXISTS cliente_documento VARCHAR(18)",
  "ALTER TABLE propostas ADD COLUMN IF NOT EXISTS local_obra VARCHAR(200)",
  "ALTER TABLE propostas ADD COLUMN IF NOT EXISTS objeto TEXT",
  "ALTER TABLE propostas ADD COLUMN IF NOT EXISTS condicoes_gerais TEXT",
  // Cadastros de apoio (equipamentos, funcionários e materiais) para escolher ao anotar gastos
  `CREATE TABLE IF NOT EXISTS cadastros (
     id SERIAL PRIMARY KEY,
     usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
     tipo VARCHAR(15) NOT NULL,
     nome VARCHAR(100) NOT NULL,
     observacao TEXT,
     criado_em TIMESTAMP DEFAULT now()
   )`,
  "CREATE UNIQUE INDEX IF NOT EXISTS ux_cadastros_nome ON cadastros(usuario_id, tipo, lower(nome))",
  "ALTER TABLE despesas ADD COLUMN IF NOT EXISTS cadastro_id INTEGER REFERENCES cadastros(id) ON DELETE SET NULL"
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
