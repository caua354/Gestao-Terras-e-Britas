-- Proposta no formato de documento e cadastros de apoio para anotar gastos.
-- Também é aplicado automaticamente quando a API inicia (backend/src/db/migrar.js).
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS cliente_documento VARCHAR(18);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS local_obra VARCHAR(200);
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS objeto TEXT;
ALTER TABLE propostas ADD COLUMN IF NOT EXISTS condicoes_gerais TEXT;

CREATE TABLE IF NOT EXISTS cadastros (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id),
  tipo VARCHAR(15) NOT NULL,          -- equipamento | funcionario | material
  nome VARCHAR(100) NOT NULL,
  observacao TEXT,
  criado_em TIMESTAMP DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_cadastros_nome ON cadastros(usuario_id, tipo, lower(nome));

ALTER TABLE despesas ADD COLUMN IF NOT EXISTS cadastro_id INTEGER REFERENCES cadastros(id) ON DELETE SET NULL;
