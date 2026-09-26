# Template de reunião

## Data

2026-09-25 

## Participantes

Luís Otávio Da Costa Britto (líder), João Lucas Trindade Diniz, Cauã Medeiros Alegre, Fernanda Moraes Soares *(confirmar se todos participaram ou ajustar conforme o real)*

## Pauta

- Revisão do que foi entregue nas Sprints 5 e 6.
- Consolidação do backlog de Tasks (Épico 0 e PBIs de RF01 a RF10) no GitHub Project.
- Correção de itens organizacionais apontados pela professora: issues sem o Type "Task" corretamente atribuído, ausência de documentação de sprint e de atas de reunião.
- Alinhamento sobre a estratégia de desenvolvimento adotada nas Sprints 5 e 6.

## Decisões

- Consolidar o modelo de dados definitivo com a tabela `itens_venda` (uma venda pode conter múltiplos produtos), corrigindo a inconsistência que existia entre o `docs/arquitetura.md` e o Artefato 2 entregue.
- Adotar, para as Sprints 5 e 6, uma estratégia de desenvolvimento em lote: implementar várias Features/Tasks relacionadas de uma vez (login e infraestrutura; depois produtos, clientes, vendas e pagamentos), em vez de uma de cada vez, para recuperar o ritmo em relação ao cronograma. Essa decisão está registrada formalmente no ADR-0002.
- Consolidar as 43 Tasks do backlog completo (Sprints 5 a 8) no GitHub Project, corrigindo os Types que estavam incorretos (issues de Feature marcadas como Task, e vice-versa) e removendo uma Task duplicada.
- Reatribuir as issues entre os quatro integrantes da equipe, encerrando a concentração indevida de tarefas em um único responsável.

## Encaminhamentos

- Luis Britto: reorganizar o GitHub Project (Types, Milestones, atribuições) e consolidar a documentação de sprints e decisões técnicas.
- Cauã Medeiros e João Lucas: revisar e testar localmente o código entregue nas Sprints 5 e 6 antes do deploy em produção.
- Fernanda Moraes: executar os testes formais pendentes (login, CRUD de produtos, isolamento de dados entre comerciantes, cálculo de saldo devedor, extrato de cobrança) e registrar as evidências.
- Equipe: realizar o deploy do back-end (Render/Railway) e do front-end (Vercel) antes do início da Sprint 7.

## Impedimentos

- Uma branch de trabalho (`feature/31-infraestrutura-e-login`) acumulou commits de escopos diferentes por várias semanas sem nunca ter sido mesclada à `main`; o código só chegou à `main` por meio de uma branch nova, que reaproveitou o trabalho existente.
- Deploy em produção ainda não realizado; sistema validado apenas em ambiente local até o momento.

## Links

- Pull Request `feature/sprint5-6-vendas-clientes` → `main`
- `docs/arquitetura.md` (versão corrigida)
- `docs/decisoes/ADR-0002-estrategia-desenvolvimento-em-lote.md`
- `sprints/sprint-05.md`, `sprints/sprint-06.md`
