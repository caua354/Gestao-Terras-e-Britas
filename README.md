# SGCC – Sistema de Gestão Comercial e Catálogo Web

Repositório institucional de Projeto Integrador criado a partir do template do CEUB.

> Professor(a): Leia as AS DIRETRIZES INSTITUCIONAIS constantes no repositório [DIRETRIZES](#), em especial o [Guia dos Professores](#) e o [checklist do GitHub Enterprise](#).
> Estudante: Leia o [guia dos alunos](#).

## Identificação do repositório

| Campo | Informação |
|---|---|
| Instituição | CEUB |
| Organização no GitHub | CampusCEUB |
| Professor(a) responsável pela criação | Prof.ª Adriana Falcomer Pontes — *(DRT a confirmar com a professora)* |
| Equipe | Luis Britto (líder), João Lucas, Cauã Medeiros, Fernanda Moraes |
| IDProjeto | 20260231 |

## Problema

A Terras e Britas Terraplanagem, empresa de Planaltina-DF que vende materiais (areia, brita, aterro), presta serviços de terraplanagem e escavação, aluga máquinas e oferece caminhão pipa, controla vendas, estoque e valores a receber de forma manual, em cadernos ou planilhas. Isso gera erros, esquecimentos e dificuldade de cobrança. Além disso, a divulgação dos materiais e serviços é feita enviando mensagens e fotos individualmente pelo WhatsApp, o que não escala, e os ERPs disponíveis no mercado são caros e complexos demais para a realidade da empresa.

## Solução proposta

O SGCC é uma aplicação web enxuta dividida em duas frentes integradas: um **painel interno**, para a equipe da Terras e Britas controlar estoque, vendas, clientes e saldo a receber, e um **catálogo digital público** integrado ao WhatsApp, que permite ao cliente final conhecer os materiais, serviços e máquinas e pedir um orçamento com um clique. O valor esperado é reduzir a inadimplência, aumentar as vendas e eliminar o controle manual em cadernos e planilhas, para otimizar a gestão financeira e mitigar riscos de perdas.

## Estrutura deste repositório

| Item | Link |
|---|---|
| Backlog | Vincular o GitHub Project |
| Sprints | [sprints/README.md](sprints/README.md) |
| Entregas | [entregas/README.md](entregas/README.md) |
| Requisitos | [docs/requisitos.md](docs/requisitos.md) |
| Arquitetura | [docs/arquitetura.md](docs/arquitetura.md) |
| Heurísticas de Nielsen | [docs/heuristicas-nielsen.md](docs/heuristicas-nielsen.md) |

## Sistema no ar

| Parte | Endereço |
|---|---|
| Site (usuário interno e catálogo público) | https://sgcc-frontend.onrender.com |
| API (back-end) | https://sgcc-backend-cv3w.onrender.com |
| Login (Admin) | cauamedeiros0311@gmail.com |
| Senha | Caua0505 |

**Como acessar:** abra o site, clique em "Cadastrar" para criar uma conta e entre. O catálogo público de cada empresa fica no link mostrado no Painel (formato `/catalogo/<id>`).

> **Aviso:** a hospedagem usa planos gratuitos. Se o sistema ficou 15 minutos sem uso, o primeiro acesso pode levar cerca de 1 minuto para responder. Depois fica rápido.

## Funcionalidades

- Cadastro de materiais, serviços e locação de máquinas, com unidades de obra (m³, tonelada, viagem, hora, diária).
- Estoque visual, com pilha animada por material e aviso de estoque baixo.
- Vendas à vista e a prazo, com local de entrega, vencimento e cancelamento.
- Clientes com saldo a receber, cobrança e pagamentos pelo WhatsApp.
- Relatórios de vendas por dia, semana e mês, por material.
- Catálogo público com pedido de orçamento pelo WhatsApp.
- Interface pensada para usuários sem familiaridade com sistemas, seguindo as 10 heurísticas de Nielsen ([docs/heuristicas-nielsen.md](docs/heuristicas-nielsen.md)).

## Tecnologias e hospedagem

| Camada | Tecnologia | Hospedagem |
|---|---|---|
| Front-end | React 18, Vite, React Router | Render (Static Site) |
| Back-end | Node.js, Express | Render (Web Service) |
| Banco de dados | PostgreSQL | Render (PostgreSQL) |

As tabelas do banco são criadas e atualizadas automaticamente quando a API inicia (`backend/src/db/migrar.js`).

## Como rodar localmente

```bash
# Back-end
cd backend
cp .env.example .env   # preencha DATABASE_URL e JWT_SECRET
npm install
npm run dev

# Front-end (em outro terminal)
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:3001
npm install
npm run dev
```

Variáveis de ambiente (nunca versionadas):

| Onde | Variável | Para quê |
|---|---|---|
| Back-end | `DATABASE_URL` | Conexão com o PostgreSQL |
| Back-end | `JWT_SECRET` | Chave de assinatura do login |
| Back-end | `CORS_ORIGIN` | Endereço do site autorizado a usar a API |
| Front-end | `VITE_API_URL` | Endereço da API |

Os arquivos `.env` não fazem parte do repositório.
