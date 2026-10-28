# Sprint 4

## Período
29/08/2026 a 08/10/2026

## Objetivo
Definir a arquitetura da solução em 3 camadas, formalizar a escolha da stack tecnológica (ADR-0001 e ADR-0002), estruturar o repositório base para o desenvolvimento e criar os scripts DDL iniciais do banco de dados.

## Milestone
Sprint 4 (GitHub)

## Itens planejados
- [x] Definição formal da Arquitetura em Camadas (Front-end React, Back-end Node.js/Express, Banco PostgreSQL).
- [x] Redação do documento `ADR-0001-stack-tecnologica.md` justificando as escolhas por custo zero e curva de aprendizagem.
- [x] Redação do documento `ADR-0002-estrategia-desenvolvimento-em-lote.md`.
- [x] Criação da documentação de Arquitetura (`docs/arquitetura.md`) e Requisitos (`docs/requisitos.md`).
- [x] Escrita do script DDL de migração inicial do banco de dados (`001_init.sql`).
- [x] Definição das políticas de contribuição e segurança (`CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`).
- [x] Preparação dos ambientes locais e pastas de código (`src/backend` e `src/frontend`).

## Responsáveis
| Pessoa | Frente |
| :--- | :--- |
| **Luis Britto** | Elaboração do `docs/arquitetura.md` e ADRs de arquitetura |
| **João Lucas** | Estruturação inicial do repositório, ficheiros de configuração e templates de issue |
| **Cauã Medeiros** | Criação da migração inicial SQL `001_init.sql` com as 6 tabelas relacionais |
| **Fernanda Moraes** | Revisão da documentação técnica e elaboração da política de segurança (`SECURITY.md`) |

## Entregas
- Ficheiros `ADR-0001-stack-tecnologica.md` e `ADR-0002-estrategia-desenvolvimento-em-lote.md` salvos em `docs/decisoes/`.
- Ficheiro `docs/arquitetura.md` detalhando componentes, integrações e riscos.
- Script de migração `src/backend/migrations/001_init.sql` pronto para ser executado no PostgreSQL (Neon).
- Estrutura base de ficheiros e ambiente do repositório pronto para a Sprint 5 (início do código).

## Issues concluídas
- #10 — Definição da Arquitetura e escrita do ADR-0001
- #11 — Criação das migrações SQL iniciais (PostgreSQL)
- #12 — Padronização de segurança e diretrizes do repositório

## Pull requests aceitos
- `feature/sprint4-arquitetura-e-infra → main`

## Evidências
- Ficheiros documentais na pasta `docs/`.
- Script SQL em `src/backend/migrations/001_init.sql`.

## Impedimentos
- Escolha do provedor de banco de dados em nuvem. Optou-se por utilizar o PostgreSQL gerenciado na **Neon** pela facilidade de integração e plano gratuito robusto.

## Retrospectiva
**O que funcionou bem:**
- A documentação detalhada preveniu decisões equivocadas de implementação.
- A equipa alinhou o uso estrito do Git Flow (1 Issue = 1 Branch = 1 PR).

**O que pode ser melhorado:**
- Iniciar o desenvolvimento de código imediatamente no primeiro dia da Sprint 5 para validar a infraestrutura local o quanto antes.

## Próximas ações
- Iniciar o desenvolvimento funcional do Painel Interno do Comerciante na Sprint 5 (Autenticação RF08, Cadastro de Produtos RF01 e Alertas de Estoque RF09).
