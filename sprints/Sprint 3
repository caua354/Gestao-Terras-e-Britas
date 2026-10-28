# Sprint 3

## Período
15/08/2026 a 28/08/2026

## Objetivo
Desenvolver a modelagem de dados conceitual e lógica do GestaoAsTerraplanagem, elaborar os diagramas de casos de uso e sequência, e entregar a primeira parte da especificação técnica (**Artefato 3 – Especificação Técnica do Sistema**).

## Milestone
Sprint 3 (GitHub)

## Itens planejados
- [x] Elaboração do Diagrama Entidade-Relacionamento (DER / Modelo Conceitual).
- [x] Modelagem Lógica do Banco de Dados PostgreSQL (tabelas `usuarios`, `clientes`, `produtos`, `vendas`, `itens_venda`, `pagamentos`).
- [x] Inclusão da tabela associativa `itens_venda` para suportar vendas com múltiplos produtos/serviços.
- [x] Mapeamento dos Diagramas de Casos de Uso (UC01 a UC11) e Diagramas de Sequência (Registo de venda a prazo e Extrato WhatsApp).
- [x] Redação e entrega do **Artefato 3 – Especificação Técnica do Sistema**.

## Responsáveis
| Pessoa | Frente |
| :--- | :--- |
| **Luis Britto** | Diagramas de Casos de Uso e Sequência em Mermaid |
| **João Lucas** | Desenho do DER e especificações da tabela `produtos` (suporte a m³, carga, hora, diária) |
| **Cauã Medeiros** | Modelagem Lógica do PostgreSQL (`vendas`, `itens_venda`, `pagamentos`) |
| **Fernanda Moraes** | Consolidação do documento do Artefato 3 e rastreabilidade de requisitos |

## Entregas
- **Artefato 3 – Especificação Técnica do Sistema** (seções de modelagem de dados e casos de uso).
- Diagrama Entidade-Relacionamento (DER) refletindo as especificidades da AS Terraplanagem (materiais, locações e serviços).
- Modelo Lógico completo com definições de chaves primárias, estrangeiras e restrições `CHECK`.

## Issues concluídas
- #4 — Modelagem de Dados Conceitual e Lógica
- #5 — Diagramas de Casos de Uso e Sequência do SGCC
- #6 — Consolidação do Artefato 3

## Pull requests aceitos
- `docs/sprint3-especificacao-tecnica → main`

## Evidências
- Ficheiro `docs/arquitetura.md` atualizado com o diagrama Mermaid da modelagem de dados.
- Ficheiro em `entregas/Artefato2_Documento_de_Software_v3.md` com a especificação técnica completa.

## Impedimentos
- Necessidade de reestruturar a entidade de produtos/vendas para aceitar frações de quantidade (ex: 6.5 m³ de areia). Ajustado alterando o tipo dos campos de `INTEGER` para `DECIMAL(10,2)`.

## Retrospectiva
**O que funcionou bem:**
- O uso de diagramas baseados em texto (Mermaid) facilitou o versionamento no próprio repositório.
- A adequação do modelo relacional para as regras de negócio da AS Terraplanagem deixou a base pronta para implementação.

**O que pode ser melhorado:**
- Aprofundar as decisões de arquitetura e infraestrutura tecnológica na sprint seguinte.


## Próximas ações
- Definir formalmente a arquitetura do sistema e os registos de decisões arquiteturais (ADR-0001 e ADR-0002) na Sprint 4.
