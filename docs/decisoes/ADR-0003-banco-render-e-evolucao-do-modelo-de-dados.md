# Template de ADR

## Título

ADR-0003 — Banco de dados no Render e evolução do modelo de dados

## Status

Aprovado

## Data

2026-11-06

## Contexto

Durante o desenvolvimento, o banco PostgreSQL estava hospedado no Neon. O serviço apresentou travamentos e erros frequentes, prejudicando os testes e a demonstração. Ao mesmo tempo, o front-end na Vercel exigia solicitar acesso ao repositório da organização CAMPUSCEUB, o que não foi possível resolver a tempo. Em paralelo, o cliente real (Terras e Britas Terraplanagem) pediu novas funcionalidades que o modelo de dados original não suportava: pagamento combinado (parte à vista e parte parcelada), retirada de material de obras sem uso de estoque, registro de gastos, balanço de entradas e saídas, propostas comerciais e remoção de clientes. O cliente também não vende sacos nem cimento, e passou a oferecer caminhão pipa.

## Decisão

1. **Hospedagem:** passar front-end (Static Site), back-end (Web Service) e banco PostgreSQL para o **Render**, todos em plano gratuito. O Neon e a Vercel deixam de ser usados.
2. **Evolução do esquema do banco**, aplicada de forma automática e idempotente na inicialização da API (`backend/src/db/migrar.js`) e documentada em `backend/migrations/004_financeiro_propostas.sql`:
   - `itens_venda.de_obra` (BOOLEAN): item retirado de obra, não desconta estoque.
   - Nova tabela `parcelas_venda` (venda, número, valor, vencimento): cronograma do pagamento combinado.
   - Nova tabela `despesas` (descrição, categoria, valor, data, forma de pagamento): gastos da empresa.
   - Nova tabela `propostas` (cliente, itens em JSONB, valor total, validade, condições, status): propostas comerciais.
   - `clientes.ativo` (BOOLEAN): permite arquivar clientes que já têm histórico.
   - Unidades de medida ajustadas: removido o "saco" (itens existentes migrados para "un", em `migrar.js`) e incluídas "diária" e "serviço" (lista validada em `backend/src/dominio.js`, sem alteração de coluna).
3. **Regras mantidas:** o saldo devedor continua **calculado** (vendas a prazo em aberto menos pagamentos), nunca armazenado. O valor interno `fiado` foi mantido no banco para não exigir migração de dados; a interface exibe "A prazo".
4. **Remoção de clientes:** cliente sem vendas é excluído de vez; cliente com vendas é apenas arquivado, para preservar o histórico, o balanço e os relatórios. Cliente com saldo devedor não pode ser arquivado.
5. **Balanço financeiro:** entradas são as vendas à vista, as entradas de pagamentos combinados e os recebimentos de vendas a prazo (vendas canceladas não contam); saídas são as despesas registradas.

## Alternativas consideradas

- **Continuar no Neon:** descartada pelos travamentos e erros frequentes.
- **Manter o front-end na Vercel:** descartada porque exigia acesso ao repositório da organização, que não estava disponível; o Render atende com Static Site.
- **Guardar o saldo devedor em coluna própria:** descartada para evitar inconsistência entre vendas, pagamentos e saldo.
- **Apagar de vez clientes com vendas:** descartada porque quebraria os valores já registrados em vendas e no balanço.
- **Ferramenta de migrações versionadas (ex.: Knex, Prisma):** adiada; para o prazo e o tamanho da equipe, o script idempotente é suficiente.

## Consequências

- O banco gratuito do Render **expira em 04/12/2026**. Antes disso será preciso renovar ou criar um banco novo e restaurá-lo com `pg_dump`, o que deve ser tratado como tarefa pendente.
- Os planos gratuitos fazem o sistema "dormir" após cerca de 15 minutos sem uso; o primeiro acesso seguinte pode levar cerca de 1 minuto.
- A migração roda a cada inicialização da API, com novas tentativas, e é segura para repetir; em contrapartida, não há histórico formal de versões do esquema além dos arquivos em `backend/migrations/`.
- Vendas com entrada ou pagamentos registrados não podem ser canceladas.
- Qualquer nova mudança de hospedagem ou de estrutura relevante do banco deve gerar um novo ADR e atualizar `docs/arquitetura.md`.

## Links relacionados

- [ADR-0001](ADR-0001-stack-tecnologica.md)
- `backend/migrations/004_financeiro_propostas.sql`
- `backend/src/db/migrar.js`
- `docs/arquitetura.md`
- `LEIA-ME-DEPLOY.md`
