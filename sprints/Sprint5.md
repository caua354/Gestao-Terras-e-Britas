# Sprint 5

## Período

09/10/2026 a 22/10/2026

## Objetivo

Entregar a base funcional do painel interno do comerciante: autenticação (RF08), cadastro de produtos (RF01) e alertas de estoque baixo (RF09), sobre a infraestrutura de front-end, back-end e banco de dados criada nesta mesma sprint.

## Milestone

Sprint 5 (GitHub)

## Itens planejados

- [x] Criar e configurar o projeto React (front-end)
- [x] Criar e configurar o projeto Node.js/Express (back-end)
- [x] Criar banco de dados PostgreSQL (Neon) e rodar as migrações iniciais
- [x] PBI — Login do comerciante (RF08): tela de login, endpoint de autenticação, hash de senha, middleware de proteção de rotas
- [x] PBI — Cadastro de produtos (RF01): formulário de cadastro, endpoints de criação/listagem, edição, exclusão
- [x] PBI — Alerta de estoque baixo (RF09): flag de estoque baixo no back-end, componente visual dedicado no painel
- [ ] Testar fluxo de login em produção (feito apenas em ambiente local até o momento)
- [ ] Deploy do back-end (Render/Railway) e do front-end (Vercel)

## Responsáveis

| Pessoa | Frente |
|---|---|
| Luis Britto | Infraestrutura, front-end, integração |
| João Lucas | Front-end (telas) |
| Cauã Medeiros | Back-end / banco de dados |
| Fernanda Moraes | Testes e validação |

## Entregas

- Projeto React funcional, com tela de login e painel interno navegável.
- Projeto Node.js/Express funcional, com autenticação via JWT e hash de senha (bcrypt).
- Banco de dados PostgreSQL (Neon), com as 6 tabelas do modelo lógico (usuarios, clientes, produtos, vendas, itens_venda, pagamentos).
- CRUD completo de produtos (criar, listar, editar, excluir), com alerta visual de estoque baixo no painel.
- Fluxo de login e cadastro de produtos testados manualmente em ambiente local (funcionando).

## Issues concluídas

- #31 — Login do comerciante (RF08) e infraestrutura inicial
- #32 — Cadastro de produtos (RF01)
- #34 — Alerta de estoque baixo (RF09)
- #35, #36, #37, #39, #40, #41, #42, #45, #46, #47, #48, #49, #54, #55, #56 — Tasks individuais correspondentes

## Pull requests aceitos

- `feature/sprint5-6-vendas-clientes` → `main` — (https://github.com/CAMPUSCEUB/SIstemadeGestaoComercial/pull/58#issue-5591181687)

## Evidências

- Prints do painel interno, tela de login, cadastro/listagem/edição/exclusão de produtos e alerta de estoque baixo funcionando (anexados na conversa da equipe e nas issues correspondentes).

## Impedimentos

- Um dos usuários criados no Neon teve a senha perdida; foi necessário criar um segundo usuário. Sem impacto no cronograma.
- Credencial do banco de dados foi exposta acidentalmente durante o desenvolvimento; a senha foi rotacionada duas vezes até ficar definitivamente fora de qualquer registro de texto compartilhado, conforme o `SECURITY.md` do repositório.
- A primeira branch de trabalho (`feature/31-infraestrutura-e-login`) acumulou commits de várias frentes diferentes (documentação, artefatos, código) sem nunca ter sido mesclada à `main`; o código só chegou à `main` através de uma branch nova (`feature/sprint5-6-vendas-clientes`), que reaproveitou o trabalho via `git stash`.
- Deploy em produção (Vercel/Render) ainda não foi realizado — sistema testado apenas em ambiente local até o fim desta sprint.

## Retrospectiva

**O que funcionou bem:**
- A divisão em camadas (front-end, back-end, banco) facilitou revisar e testar cada parte isoladamente.
- Reaproveitar o padrão de código de uma Task para a próxima (ex.: RF01 servindo de modelo para RF02) acelerou o desenvolvimento.

**O que pode ser melhorado:**
- Falta de disciplina no uso de branches no início: uma única branch acumulou trabalho de escopos diferentes por várias semanas, dificultando o merge.
- Deploy em produção foi deixado para depois do previsto; precisa entrar mais cedo na próxima sprint.

**Ações de melhoria:**
- Reforçar a regra de "1 branch = 1 issue (ou grupo de issues do mesmo escopo)", encerrando/mesclando branches assim que o trabalho correspondente termina, em vez de deixá-las abertas por muito tempo.
- Priorizar o deploy (Task pendente do Épico 0) logo no início da Sprint 6, antes de novas funcionalidades.

## Próximas ações

- Realizar o deploy do back-end e do front-end e testar a integração em produção.
- Testar o fluxo de login e o CRUD de produtos formalmente (Fernanda), com evidências registradas.
