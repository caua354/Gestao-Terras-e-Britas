-- Material de obra, parcelas, gastos e propostas.
-- Também é aplicado automaticamente quando a API inicia (backend/src/db/migrar.js); este arquivo documenta a mudança.
ALTER TABLE itens_venda ADD COLUMN IF NOT EXISTS de_obra BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS parcelas_venda (
  id SERIAL PRIMARY KEY,
  venda_id INTEGER NOT NULL REFERENCES vendas(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  vencimento DATE NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_parcelas_venda ON parcelas_venda(venda_id);

CREATE TABLE IF NOT EXISTS despesas (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  descricao VARCHAR(150) NOT NULL,
  categoria VARCHAR(20) NOT NULL DEFAULT 'outros',
  valor NUMERIC(12,2) NOT NULL CHECK (valor > 0),
  data_despesa DATE NOT NULL DEFAULT CURRENT_DATE,
  forma_pagamento VARCHAR(15),
  observacao TEXT,
  criado_em TIMESTAMP DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_despesas_usuario_data ON despesas(usuario_id, data_despesa);

CREATE TABLE IF NOT EXISTS propostas (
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
);
CREATE INDEX IF NOT EXISTS idx_propostas_usuario ON propostas(usuario_id, criado_em);

-- Clientes podem ser arquivados (somem das listas, mas o histórico de vendas continua).
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
