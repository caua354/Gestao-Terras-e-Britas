-- Adaptação do modelo à Terras e Britas (materiais, serviços e locação de máquinas).
-- Também é aplicada automaticamente quando a API inicia (src/db/migrar.js).

-- Tipo do item, controle de estoque, ativação e capacidade do pátio
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS tipo VARCHAR(10) NOT NULL DEFAULT 'material';
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS controla_estoque BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS ativo BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS capacidade NUMERIC(12,2);

-- Quantidades com casas decimais (ex.: 6,5 m³)
ALTER TABLE produtos ALTER COLUMN quantidade_estoque TYPE NUMERIC(12,2);
ALTER TABLE produtos ALTER COLUMN estoque_minimo TYPE NUMERIC(12,2);
ALTER TABLE itens_venda ALTER COLUMN quantidade TYPE NUMERIC(12,2);

-- Dados de entrega e cobrança
ALTER TABLE vendas ADD COLUMN IF NOT EXISTS data_vencimento DATE;
ALTER TABLE vendas ADD COLUMN IF NOT EXISTS local_entrega VARCHAR(200);
ALTER TABLE vendas ADD COLUMN IF NOT EXISTS observacao TEXT;
ALTER TABLE pagamentos ADD COLUMN IF NOT EXISTS forma_pagamento VARCHAR(15);
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cpf_cnpj VARCHAR(18);

CREATE INDEX IF NOT EXISTS idx_vendas_usuario_data ON vendas(usuario_id, data_venda);
