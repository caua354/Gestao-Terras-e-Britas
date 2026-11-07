# Template de ADR

## Título

ADR-0001 — Escolha da stack tecnológica do SGCC

## Status

Aprovado — parcialmente substituído pelo [ADR-0003](ADR-0003-banco-render-e-evolucao-do-modelo-de-dados.md) (hospedagem e modelo de dados). As escolhas de React, Node.js/Express, PostgreSQL e `wa.me` continuam válidas.

## Data

2026-09-04

## Contexto

A equipe do SGCC é iniciante em desenvolvimento de aplicações web completas e precisava definir front-end, back-end, banco de dados e hospedagem antes de iniciar o Artefato 3 (arquitetura e modelagem do banco). As restrições consideradas foram: custo (a solução deve ter custo operacional zero durante o semestre), dificuldade (equipe iniciante, prazo até 26/11/2026) e qualidade (arquitetura clara o suficiente para ser avaliada e para suportar as funcionalidades do catálogo digital, controle de estoque, clientes e vendas fiadas).

## Decisão

Adotar a seguinte stack:

- **Front-end**: React (SPA)
- **Back-end**: Node.js + Express (API REST)
- **Banco de dados**: PostgreSQL
- **Hospedagem do front-end**: Vercel *(substituída: ver ADR-0003, hoje no Render)*
- **Hospedagem do back-end e do banco**: Render ou Railway *(banco no Neon durante o desenvolvimento; hoje no Render, ver ADR-0003)*
- **Integração com WhatsApp**: link `wa.me` com mensagem pré-formatada (sem API paga)

## Alternativas consideradas

- **Django (Python), full-stack monolítico**: reduziria o número de peças móveis, mas deixaria a separação entre front-end e back-end menos evidente, o que prejudicaria a clareza do diagrama de arquitetura exigido pela disciplina. Descartada por esse motivo, mantida como alternativa de menor risco caso a equipe enfrente dificuldades sérias com JavaScript.
- **PHP puro + MySQL**: descartada por ter, atualmente, menos material de apoio atualizado em português e por não trazer vantagem de reaproveitamento de linguagem entre camadas.

## Consequências

- A equipe precisará estudar React e Node.js/Express, mas usará apenas uma linguagem (JavaScript) em toda a aplicação, o que reduz a curva de aprendizado combinada.
- A separação clara entre front-end, back-end e banco facilita a divisão de tarefas entre os quatro integrantes da equipe.
- O custo operacional do projeto permanece zero durante o semestre, usando as camadas gratuitas da Vercel e do Render/Railway.
- Qualquer mudança futura de stack exigirá um novo ADR, atualizando também `docs/arquitetura.md`.

## Links relacionados

- [docs/arquitetura.md](../arquitetura.md)
- Documento de Software SGCC — versão 3 (seções 6.3, 9 e 10)
