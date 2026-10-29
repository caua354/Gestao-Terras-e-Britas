-- Unidade de medida dos itens (un, m3, t, viagem, saco, hora, diaria, servico).
-- Também é aplicada automaticamente quando a API inicia; este arquivo documenta a mudança.
ALTER TABLE produtos ADD COLUMN IF NOT EXISTS unidade VARCHAR(10) NOT NULL DEFAULT 'un';
