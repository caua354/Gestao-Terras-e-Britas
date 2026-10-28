# Sprint 4 — Planning e Review

---

# Template de reunião — Sprint Planning (Sprint 4)

## Data
2026-08-29

## Participantes
- Luis Britto — `docs/arquitetura.md` e ADRs de arquitetura
- João Lucas — Estruturação do repositório, arquivos de configuração e templates de issue
- Cauã Medeiros — Migração inicial SQL `001_init.sql`
- Fernanda Moraes — Revisão da documentação técnica e `SECURITY.md`

## Pauta
- **Período da sprint:** 2026-08-29 a 2026-10-08
- **Objetivo:** definir a arquitetura da solução em 3 camadas, formalizar a stack tecnológica (ADR-0001 e ADR-0002), estruturar o repositório base e criar os scripts DDL iniciais do banco.
- **Itens candidatos:**
  - Arquitetura em Camadas (front-end React, back-end Node.js/Express, banco PostgreSQL).
  - `ADR-0001-stack-tecnologica.md`, justificando as escolhas por custo zero e curva de aprendizagem.
  - `ADR-0002-estrategia-desenvolvimento-em-lote.md`.
  - Documentação de Arquitetura (`docs/arquitetura.md`) e Requisitos (`docs/requisitos.md`).
  - Script DDL de migração inicial (`001_init.sql`).
  - Políticas de contribuição e segurança (`CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`).
  - Preparação dos ambientes locais e pastas de código (`src/backend` e `src/frontend`).

## Decisões
- Os sete itens acima compõem o escopo comprometido da sprint.
- Arquitetura em 3 camadas: React, Node.js/Express e PostgreSQL.
- Stack escolhida por custo zero e curva de aprendizagem (a ser formalizada no ADR-0001).

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Luis Britto | Elaborar `docs/arquitetura.md` e os ADRs de arquitetura | 2026-10-08 |
| João Lucas | Estruturar o repositório, os arquivos de configuração e os templates de issue | 2026-10-08 |
| Cauã Medeiros | Criar a migração inicial `001_init.sql` com as 6 tabelas | 2026-10-08 |
| Fernanda Moraes | Revisar a documentação técnica e elaborar o `SECURITY.md` | 2026-10-08 |

## Impedimentos
- Dependência: modelo lógico do Artefato 3 (Sprint 3), base do script DDL.
- Decisão pendente no início da sprint: provedor de banco de dados em nuvem.

## Links
- Milestone: Sprint 4 (GitHub)
- Referência: Artefato 3 – Especificação Técnica do Sistema

---

# Template de reunião — Sprint Review (Sprint 4)

## Data
2026-10-08

## Participantes
- Luis Britto — Arquitetura e ADRs
- João Lucas — Repositório, configuração e templates de issue
- Cauã Medeiros — Migração `001_init.sql`
- Fernanda Moraes — Revisão técnica e política de segurança

## Pauta
- Revisão do objetivo: arquitetura, ADRs, repositório base e DDL inicial.
- Revisão dos sete itens planejados.
- Retrospectiva e próximas ações.

## Decisões
- **Concluído (7 de 7 itens).**
- **Entregas aceitas:**
  - `ADR-0001-stack-tecnologica.md` e `ADR-0002-estrategia-desenvolvimento-em-lote.md` em `docs/decisoes/`.
  - `docs/arquitetura.md`, detalhando componentes, integrações e riscos.
  - Script `src/backend/migrations/001_init.sql`, pronto para execução no PostgreSQL (Neon).
  - Estrutura base do repositório e do ambiente, pronta para o início do código na Sprint 5.
- **Decisão de infraestrutura:** PostgreSQL gerenciado na **Neon**, pela facilidade de integração e plano gratuito robusto.
- **Retrospectiva:**
  - Funcionou bem: a documentação detalhada evitou decisões equivocadas de implementação; a equipe alinhou o uso estrito do Git Flow (1 Issue = 1 Branch = 1 PR).
  - A melhorar: iniciar o código já no primeiro dia da Sprint 5, para validar a infraestrutura local o quanto antes.

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Equipe | Iniciar o Painel Interno do Comerciante: Autenticação (RF08), Cadastro de Produtos (RF01) e Alertas de Estoque (RF09) | Sprint 5 (início em 2026-10-09) |
| Equipe | Começar o desenvolvimento de código no primeiro dia da Sprint 5 | 2026-10-09 |

## Impedimentos
- Escolha do provedor de banco em nuvem, resolvida com a opção pela Neon.

## Links
- Issues concluídas: #10 (Arquitetura e ADR-0001), #11 (Migrações SQL iniciais) e #12 (Segurança e diretrizes do repositório)
- Pull request aceito: `feature/sprint4-arquitetura-e-infra → main`
- Evidências:
  - Arquivos na pasta `docs/`
  - `src/backend/migrations/001_init.sql`
