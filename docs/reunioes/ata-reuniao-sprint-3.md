# Sprint 3 — Planning e Review

---

# Template de reunião — Sprint Planning (Sprint 3)

## Data
2026-08-15

## Participantes
- Luis Britto — Diagramas de Casos de Uso e Sequência em Mermaid
- João Lucas — Desenho do DER e especificações da tabela `produtos`
- Cauã Medeiros — Modelagem Lógica do PostgreSQL (`vendas`, `itens_venda`, `pagamentos`)
- Fernanda Moraes — Consolidação do Artefato 3 e rastreabilidade de requisitos

## Pauta
- **Período da sprint:** 2026-08-15 a 2026-08-28
- **Objetivo:** desenvolver a modelagem de dados conceitual e lógica do GestaoAsTerraplanagem, elaborar os diagramas de casos de uso e sequência e entregar a primeira parte da especificação técnica (Artefato 3).
- **Itens candidatos:**
  - Diagrama Entidade-Relacionamento (DER / Modelo Conceitual).
  - Modelagem Lógica do PostgreSQL (`usuarios`, `clientes`, `produtos`, `vendas`, `itens_venda`, `pagamentos`).
  - Tabela associativa `itens_venda`, para vendas com múltiplos produtos/serviços.
  - Diagramas de Casos de Uso (UC01 a UC11) e de Sequência (registro de venda a prazo e extrato WhatsApp).
  - Redação e entrega do Artefato 3 – Especificação Técnica do Sistema.

## Decisões
- Os cinco itens acima compõem o escopo comprometido da sprint.
- Banco de dados relacional em PostgreSQL, com tabela associativa `itens_venda`.
- Diagramas em Mermaid, para versionar no próprio repositório.
- Tabela `produtos` deve suportar as unidades da AS Terraplanagem (m³, carga, hora, diária).

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Luis Britto | Elaborar os Diagramas de Casos de Uso e Sequência em Mermaid | 2026-08-28 |
| João Lucas | Desenhar o DER e especificar a tabela `produtos` | 2026-08-28 |
| Cauã Medeiros | Modelar a lógica do PostgreSQL (`vendas`, `itens_venda`, `pagamentos`) | 2026-08-28 |
| Fernanda Moraes | Consolidar o Artefato 3 e a rastreabilidade de requisitos | 2026-08-28 |

## Impedimentos
- Nenhum impedimento registrado antes do início da sprint.
- Dependência: Épicos, Features e PBIs definidos no Artefato 2 (Sprint 2).

## Links
- Milestone: Sprint 3 (GitHub)
- Referência: Artefato 2 – Backlog e Planejamento

---

# Template de reunião — Sprint Review (Sprint 3)

## Data
2026-08-28

## Participantes
- Luis Britto — Casos de Uso e Sequência
- João Lucas — DER e tabela `produtos`
- Cauã Medeiros — Modelagem Lógica do PostgreSQL
- Fernanda Moraes — Consolidação do Artefato 3 e rastreabilidade

## Pauta
- Revisão do objetivo: modelagem de dados, diagramas e Artefato 3.
- Revisão dos cinco itens planejados.
- Retrospectiva e próximas ações.

## Decisões
- **Concluído (5 de 5 itens):** DER; modelo lógico com as seis tabelas; tabela `itens_venda`; Casos de Uso UC01–UC11 e diagramas de sequência; Artefato 3.
- **Entregas aceitas:**
  - Artefato 3 – Especificação Técnica do Sistema (modelagem de dados e casos de uso).
  - DER refletindo as especificidades da AS Terraplanagem (materiais, locações e serviços).
  - Modelo Lógico completo, com chaves primárias, estrangeiras e restrições `CHECK`.
- **Ajuste de modelo:** campos de quantidade alterados de `INTEGER` para `DECIMAL(10,2)`, para aceitar frações (ex.: 6,5 m³ de areia).
- **Retrospectiva:**
  - Funcionou bem: diagramas em Mermaid facilitaram o versionamento; o modelo relacional ficou adequado às regras de negócio e pronto para implementação.
  - A melhorar: aprofundar as decisões de arquitetura e infraestrutura na sprint seguinte.

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Equipe | Definir formalmente a arquitetura e os registros de decisão arquitetural (ADR-0001 e ADR-0002) | Sprint 4 (início em 2026-08-29) |

## Impedimentos
- Necessidade de reestruturar produtos/vendas para aceitar frações de quantidade. Resolvido alterando `INTEGER` para `DECIMAL(10,2)`.

## Links
- Issues concluídas: #4 (Modelagem de Dados), #5 (Casos de Uso e Sequência do SGCC) e #6 (Consolidação do Artefato 3)
- Pull request aceito: `docs/sprint3-especificacao-tecnica → main`
- Evidências:
  - `docs/arquitetura.md` com o diagrama Mermaid da modelagem de dados
  - `entregas/Artefato2_Documento_de_Software_v3.md` com a especificação técnica (nome do arquivo conforme registrado na Sprint 3)
