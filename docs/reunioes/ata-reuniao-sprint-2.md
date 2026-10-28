# Sprint 2 — Planning e Review

---

# Template de reunião — Sprint Planning (Sprint 2)

## Data
2026-08-08

## Participantes
- Luis Britto — Organização do Backlog no GitHub Projects e priorização de PBIs
- João Lucas — User Stories do Épico de Catálogo e WhatsApp
- Cauã Medeiros — User Stories de Estoque, Clientes e Fiado
- Fernanda Moraes — Documentação do Artefato 2 e mapeamento dos Requisitos Não Funcionais

## Pauta
- **Período da sprint:** 2026-08-08 a 2026-08-14
- **Objetivo:** detalhar o backlog do produto, definir a estrutura de Épicos, Features (RF/RNF), PBIs e Tasks, elaborar o roadmap de desenvolvimento e formalizar o Artefato 2 – Backlog e Planejamento.
- **Itens candidatos:**
  - Elaboração do Artefato 2 (Backlog e Planejamento).
  - Estruturação da hierarquia no GitHub Projects: Epic → Feature → PBI → Task.
  - Redação das User Stories (PBIs) com critérios de aceite.
  - Mapeamento dos Épicos: Estoque, Clientes e Fiado, Catálogo e WhatsApp, Autenticação e Infraestrutura.
  - Cronograma de desenvolvimento do semestre (Sprints 3 a 8).

## Decisões
- Os cinco itens acima compõem o escopo comprometido da sprint.
- Hierarquia de trabalho adotada: Epic → Feature → PBI → Task.
- Regra central de negócio: o saldo devedor é calculado dinamicamente, sem armazenamento redundante.

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Luis Britto | Organizar o backlog no GitHub Projects e priorizar os PBIs | 2026-08-14 |
| João Lucas | Detalhar as User Stories do Épico de Catálogo e WhatsApp | 2026-08-14 |
| Cauã Medeiros | Detalhar as User Stories de Estoque, Clientes e Fiado | 2026-08-14 |
| Fernanda Moraes | Documentar o Artefato 2 e mapear os Requisitos Não Funcionais | 2026-08-14 |

## Impedimentos
- Nenhum impedimento registrado antes do início da sprint.
- Ponto de atenção herdado da Sprint 1: manter o versionamento centralizado no repositório do GitHub.

## Links
- Milestone: Sprint 2 (GitHub)
- Referência: Requisitos RF01–RF10 e RNF01–RNF07 levantados na Sprint 1

---

# Template de reunião — Sprint Review (Sprint 2)

## Data
2026-08-14

## Participantes
- Luis Britto — Backlog no GitHub Projects e priorização
- João Lucas — User Stories de Catálogo e WhatsApp
- Cauã Medeiros — User Stories de Estoque, Clientes e Fiado
- Fernanda Moraes — Documentação do Artefato 2 e Requisitos Não Funcionais

## Pauta
- Revisão do objetivo: backlog detalhado, Épicos/Features/PBIs/Tasks definidos e Artefato 2 formalizado.
- Revisão dos cinco itens planejados.
- Retrospectiva e próximas ações.

## Decisões
- **Concluído (5 de 5 itens):** Artefato 2 elaborado; hierarquia criada no GitHub Projects; User Stories com critérios de aceite redigidas; Épicos mapeados; cronograma das Sprints 3 a 8 definido.
- **Entregas aceitas:**
  - Artefato 2 – Documento de Software v2 (Backlog e Planejamento).
  - GitHub Projects e Issues configurados com os 5 Épicos principais (Épicos 0 a 4).
  - Fluxo completo de cobrança por WhatsApp e regra central de negócio (saldo devedor calculado, sem armazenamento redundante).
- **Retrospectiva:**
  - Funcionou bem: a divisão por Épicos ajudou a visualizar a evolução do sistema; o cálculo dinâmico do saldo devedor evitou redundância de dados desde a concepção.
  - A melhorar: atualizar os status das issues com mais frequência.

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Equipe | Iniciar a especificação técnica e a modelagem de dados (Artefato 3) | Início da Sprint 3 (2026-08-15) |
| Equipe | Atualizar com maior frequência os status das issues | Contínuo, a partir da Sprint 3 |

## Impedimentos
- Dúvidas sobre a melhor granularidade das tarefas no GitHub, resolvidas após alinhar a hierarquia padrão Epic → Feature → PBI → Task.

## Links
- Issues concluídas: #2 (Backlog do Produto e Artefato 2) e #3 (Épicos e rotulagem no GitHub Projects)
- Pull request aceito: `docs/sprint2-backlog → main`
- Evidências:
  - `entregas/Artefato2_Documento_de_Software_v3.md` (seções de backlog e requisitos)
  - Issues vinculadas às Features RF01–RF10 e RNF01–RNF07
