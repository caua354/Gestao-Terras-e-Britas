# Template de ADR

## Título

ADR-0004 — Cadastros de apoio, modelo de proposta e ajustes do painel

## Status

Aprovado

## Data

2026-11-13

## Contexto

Após o uso do sistema pelo cliente (Terras e Britas Terraplanagem), surgiram três necessidades: (1) a proposta de serviço precisa seguir o modelo de documento que a empresa já usa (proposta comercial de locação, com CNPJ, objeto, itens, condições e assinaturas de contratada e contratante); (2) anotar gastos exigia digitar sempre o mesmo texto; (3) o painel repetia informações (vendas do mês no gráfico e no indicador) e escondia o balanço de entradas e saídas.

## Decisão

1. **Evolução do esquema do banco** (aplicada automaticamente em `backend/src/db/migrar.js` e documentada em `backend/migrations/005_cadastros_e_modelo_proposta.sql`):
   - `propostas`: novas colunas `cliente_documento`, `local_obra`, `objeto` e `condicoes_gerais`.
   - Nova tabela `cadastros` (`tipo` equipamento, funcionário ou material; `nome`; `observacao` opcional), com nome único por tipo e usuário.
   - `despesas.cadastro_id` (opcional, `ON DELETE SET NULL`): o gasto guarda também a descrição em texto, então continua no balanço se o cadastro for excluído.
2. **Nova unidade de medida "mês"** para locações mensais nas propostas.
3. **Proposta em formato de documento:** "Nova proposta" abre o modelo em branco, cada proposta salva fica na lista e a impressão inclui razão social, CNPJ e bloco de assinaturas.
4. **Dados da empresa** centralizados em `frontend/src/empresa.js` (razão social AS Terraplanagem e Transportes LTDA, CNPJ 36.662.993/0001-04, telefone/WhatsApp (61) 99534-7073).
5. **Painel:** abre nas vendas do mês; os indicadores "Vendido hoje" e "Vendido neste mês" são omitidos quando o gráfico já mostra o mesmo período. A aba "Dinheiro" passou a se chamar "Faturamento".

## Alternativas consideradas

- **Campo de texto livre para quem recebeu o gasto:** descartada por gerar nomes diferentes para o mesmo item e dificultar relatórios futuros por equipamento ou funcionário.
- **Vínculo obrigatório do gasto com o cadastro:** descartada porque o usuário precisa poder anotar um gasto rapidamente, sem cadastro prévio.
- **Gerar a proposta apenas como arquivo Word:** mantido como modelo de apoio, mas o sistema passou a gerar o documento para guardar o histórico e enviar pelo WhatsApp.

## Consequências

- Relatórios futuros por equipamento ou funcionário serão possíveis a partir de `despesas.cadastro_id`.
- O telefone do catálogo público e do WhatsApp passou a ser (61) 99534-7073.
- Propostas antigas continuam válidas; os campos novos ficam vazios nelas.
- Qualquer nova mudança relevante de estrutura do banco deve gerar um novo ADR e atualizar `docs/arquitetura.md`.

## Links relacionados

- [ADR-0003](ADR-0003-banco-render-e-evolucao-do-modelo-de-dados.md)
- `backend/migrations/005_cadastros_e_modelo_proposta.sql`
- `backend/src/db/migrar.js`
