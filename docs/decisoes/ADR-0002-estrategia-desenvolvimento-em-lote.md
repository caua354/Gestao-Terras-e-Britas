# Template de ADR

## Título

ADR-0002 — Estratégia de desenvolvimento em lote nas Sprints 5 e 6

## Status

Aprovado

## Data

2026-09-26

## Contexto

O cronograma original da disciplina previa o desenvolvimento requisito por requisito, com Tasks abertas, codadas, testadas e mescladas uma de cada vez, dentro do ritmo normal de uma sprint de 2 semanas. Ao longo do semestre, sucessivas mudanças de instrução (novas entregas de artefatos, correções de estrutura de documentação, reorganização do backlog) consumiram tempo que reduziu a janela disponível para codificação das Sprints 5 e 6. Seguir estritamente o fluxo de "uma Task por vez" nesse cenário colocaria em risco a entrega dos requisitos funcionais RF01 a RF05 dentro do prazo do cronograma vigente.

## Decisão

Adotar, para as Sprints 5 e 6, uma estratégia de desenvolvimento em lote: implementar de uma só vez o conjunto de Features relacionadas de cada sprint (Sprint 5: infraestrutura, login, cadastro de produtos e alerta de estoque; Sprint 6: cadastro de clientes, registro de vendas, saldo devedor, pagamentos e extrato de cobrança), revisando e testando manualmente o conjunto depois de pronto, em vez de abrir, codar e mesclar uma Task isolada por vez.

## Alternativas consideradas

- **Manter o fluxo estrito de uma Task por vez**: descartada para estas duas sprints por não ser viável dentro do tempo restante, dado o histórico de mudanças de escopo já absorvido pela equipe.
- **Reduzir o escopo das Sprints 5 e 6** (entregar menos RFs): descartada porque os requisitos RF01 a RF05 formam uma cadeia de dependência (produtos → vendas → saldo devedor → extrato) e entregar apenas parte deles geraria uma demonstração incompleta e pouco útil para avaliação.

## Consequências

- O código foi entregue mais rápido, mas em commits agrupados por conjunto de funcionalidades (ex.: "clientes, saldo devedor e extrato" em um único commit), em vez de um commit por Task individual.
- A revisão e os testes manuais passaram a ocorrer **depois** da implementação de todo o lote, exigindo atenção redobrada da responsável por testes (Fernanda Moraes) para não deixar passar problemas que, no fluxo Task-a-Task, seriam pegos mais cedo.
- A rastreabilidade individual de "quem fez exatamente qual Task" fica um pouco mais difícil de reconstruir a partir do histórico de commits isolado; por isso, as Tasks correspondentes a cada trecho de código foram explicitamente referenciadas nos relatórios de sprint (`sprints/sprint-05.md`, `sprints/sprint-06.md`).
- Esta estratégia é entendida como uma exceção pontual, motivada pela compressão de cronograma, e não como o padrão permanente de trabalho da equipe — a partir da Sprint 7, a equipe pretende retomar o fluxo de uma Task por vez, conforme a governança institucional recomenda.

## Links relacionados

- `sprints/sprint-05.md`
- `sprints/sprint-06.md`
- `docs/reunioes/ata-reuniao-sprints-5-6.md`
