# Documento de Software v2: Sistema de Gestão Comercial (SGCC)

**Artefato 2: Gestão do Produto**

**Instituição:** Centro Universitário de Brasília (CEUB)
**Curso:** Tecnólogo em Análise e Desenvolvimento de Sistemas
**Disciplina:** Projeto Integrador II
**Orientadora:** Profa. Adriana Falcomer Pontes
**Organização atendida:** AS Terraplanagem (DVO)
**Local e data:** Brasília, setembro de 2026
**Versão:** 2.0

**Equipe:**

| Matrícula | Nome |
|---|---|
| 22605421 | João Lucas Trindade Diniz |
| 22553411 | Cauã Medeiros Alegre |
| 22553336 | Luís Otávio Da Costa Britto |
| 22504037 | Fernanda Moraes Soares |

## Sumário

1. [Contexto da organização atendida](#1-contexto-da-organização-atendida)
2. [Requisitos atualizados e refinados](#2-requisitos-atualizados-e-refinados)
3. [Modelagem de dados](#3-modelagem-de-dados)
4. [Modelagem do sistema](#4-modelagem-do-sistema)
5. [Especificação da arquitetura e projeto de software](#5-especificação-da-arquitetura-e-projeto-de-software)
6. [Rastreabilidade](#6-rastreabilidade)
7. [Pontos a confirmar com a AS Terraplanagem](#7-pontos-a-confirmar-com-a-as-terraplanagem)

## 1. Contexto da organização atendida

O SGCC está sendo desenvolvido para a **AS Terraplanagem**, empresa localizada no DVO que oferece soluções completas em terraplanagem, escavações, demolição e aterro, fornecimento de terra, areia e outros materiais, e aluguel de retroescavadeiras e máquinas pesadas.

Esse contexto define o que o sistema precisa controlar:

- **Materiais** vendidos por unidade de medida (por exemplo, m³ ou carga), com controle de estoque.
- **Serviços** prestados (terraplanagem, escavação, demolição, aterro), sem controle de estoque.
- **Locação de máquinas**, cobrada por hora ou diária, sem controle de estoque de consumo.
- **Vendas a prazo**, em que o cliente (obra, construtora ou pessoa física) recebe o material ou serviço e paga depois, de uma vez ou em pagamentos parciais.
- **Vitrine pública** para o cliente final conhecer os materiais, serviços e máquinas e iniciar o atendimento pelo WhatsApp.

Nesta versão, o termo **venda a prazo** substitui a nomenclatura anterior em todo o documento, inclusive no modelo de dados.

## 2. Requisitos atualizados e refinados

Os requisitos foram revisados a partir da Versão 1, com a inclusão de critérios de aceite, regras de negócio e a adaptação ao contexto da AS Terraplanagem. A vinculação às issues no repositório institucional está registrada em `docs/requisitos.md`.

### 2.1 Requisitos funcionais (RF)

| Código | Descrição | Critérios de aceite |
|---|---|---|
| RF01 | O sistema deve permitir cadastrar, editar, listar e desativar itens do catálogo: materiais (terra, areia etc.), serviços e locação de máquinas, com nome, tipo, unidade de medida, preço e foto. Para materiais, também a quantidade em estoque e o estoque mínimo. | Item salvo aparece na listagem. Nome, tipo, unidade e preço são obrigatórios. Preço não pode ser negativo. Item desativado deixa de aparecer no catálogo público. |
| RF02 | O sistema deve permitir cadastrar clientes com dados de contato (nome, telefone, endereço e CPF/CNPJ opcional) e consultar seu histórico de compras. | Nome e telefone são obrigatórios. A tela do cliente mostra suas vendas e seu saldo devedor. |
| RF03 | O sistema deve permitir registrar vendas à vista ou a prazo, vinculadas a um cliente, com um ou mais itens, e registrar pagamentos, inclusive parciais, nas vendas a prazo. | Venda tem ao menos um item. Venda à vista nasce quitada. Venda a prazo nasce aberta. Pagamento não pode ser maior que o saldo da venda. Venda com item de material baixa o estoque. |
| RF04 | O sistema deve calcular e exibir automaticamente o saldo devedor de cada cliente. | Saldo = soma das vendas a prazo não canceladas menos soma dos pagamentos. Ao registrar um pagamento, o novo saldo é exibido sem recarregar manualmente. |
| RF05 | O sistema deve gerar um extrato de cobrança, em texto formatado, para envio ao cliente via WhatsApp. | O extrato lista as vendas em aberto, os pagamentos e o saldo. O botão abre o WhatsApp com a mensagem pronta. |
| RF06 | O sistema deve exibir um catálogo digital público com os materiais, serviços e máquinas disponíveis, sem necessidade de login. | Acessível sem autenticação. Mostra apenas itens ativos. Não expõe dados de clientes nem de vendas. |
| RF07 | O sistema deve permitir que o cliente final inicie o atendimento pelo catálogo, abrindo o WhatsApp da AS Terraplanagem com mensagem pré-formatada. | O botão gera um link `wa.me` com o nome do item na mensagem. Funciona em celular e desktop. |
| RF08 | O sistema deve autenticar o comerciante (login) para acesso ao painel interno. | Rotas do painel retornam acesso negado sem login válido. Credencial inválida exibe mensagem de erro. Senha é armazenada com hash. |
| RF09 | O sistema deve emitir alertas quando o estoque de um material estiver igual ou abaixo do estoque mínimo. | O alerta aparece no painel. Itens sem controle de estoque (serviços e locações) não geram alerta. |
| RF10 | O sistema deve permitir consultar o histórico de vendas, pagamentos e clientes, com filtros por período e cliente. | A lista é ordenada da mais recente para a mais antiga. Filtros por período e por cliente funcionam combinados. |

### 2.2 Requisitos não funcionais (RNF)

| Código | Descrição | Forma de verificação |
|---|---|---|
| RNF01 | **Usabilidade:** interface simples, utilizável sem treinamento prévio, adequada a usuários com baixo letramento digital. | Teste com o comerciante: registrar uma venda a prazo sem ajuda. |
| RNF02 | **Responsividade:** a aplicação deve funcionar corretamente em celular e desktop. | Verificação em tela de celular e de computador. |
| RNF03 | **Desempenho:** o catálogo digital deve carregar em, no máximo, 3 segundos em conexão padrão. | Medição no navegador (aba de rede ou Lighthouse). |
| RNF04 | **Segurança:** os dados de clientes e vendas devem ser protegidos, em conformidade com a LGPD. | Senhas com hash, HTTPS, rotas protegidas por token, coleta apenas dos dados necessários. |
| RNF05 | **Disponibilidade:** o catálogo digital deve estar acessível 24 horas por dia, 7 dias por semana. | Implantação em nuvem. A meta considera as limitações das camadas gratuitas. |
| RNF06 | **Portabilidade:** aplicação 100% web, sem necessidade de instalação local. | Acesso por navegador em qualquer dispositivo. |
| RNF07 | **Custo operacional zero** durante o semestre, utilizando camadas gratuitas de hospedagem. | Uso exclusivo de planos gratuitos (Vercel, Render e PostgreSQL gerenciado). |

### 2.3 Regras de negócio (RN)

| Código | Regra |
|---|---|
| RN01 | O saldo devedor nunca é armazenado: é sempre calculado a partir das vendas a prazo e dos pagamentos, evitando dados redundantes. |
| RN02 | Venda à vista é criada com status `quitada`. Venda a prazo é criada com status `aberta`. |
| RN03 | O status da venda a prazo muda para `parcial` após um pagamento menor que o saldo e para `quitada` quando o saldo chega a zero. |
| RN04 | Um pagamento não pode ultrapassar o saldo restante da venda. |
| RN05 | Venda cancelada não entra no cálculo do saldo devedor e devolve ao estoque a quantidade dos materiais. Só é permitido cancelar venda sem pagamentos. |
| RN06 | O preço do item é copiado para a venda no momento do registro. Alterar o preço no catálogo não altera vendas já feitas. |
| RN07 | Apenas itens do tipo material controlam estoque. Serviços e locações não geram baixa nem alerta. |
| RN08 | Cada comerciante enxerga somente os seus próprios clientes, itens e vendas. |

## 3. Modelagem de dados

A modelagem foi estruturada em dois níveis: o **Modelo Conceitual (DER)**, que identifica as entidades do domínio e seus relacionamentos, e o **Modelo Lógico**, que traduz essas entidades em tabelas relacionais para o PostgreSQL.

### 3.1 Refinamentos em relação ao modelo anterior

| Mudança | Motivo |
|---|---|
| Nova tabela `itens_venda` | Uma entrega ou serviço pode ter mais de um item (por exemplo, terra e areia na mesma venda). Antes, cada venda tinha um único produto. |
| `produtos` ganha `tipo`, `unidade`, `controla_estoque` e `ativo` | O catálogo mistura materiais, serviços e locações, com unidades de medida diferentes (m³, carga, hora, diária). |
| Quantidades passam de INTEGER para DECIMAL | Materiais são vendidos em frações (por exemplo, 6,5 m³). |
| `vendas.tipo` passa a aceitar `a_vista` e `a_prazo` | Padronização do termo venda a prazo. |
| `vendas.status` com valores definidos | Controle do ciclo: aberta, parcial, quitada e cancelada. |
| Novos campos `data_vencimento`, `local_entrega` e `observacao` em `vendas` | Cobrança por prazo e entrega em obra. |
| `pagamentos.forma_pagamento` | Registrar como o cliente pagou (Pix, dinheiro, transferência ou cartão). |
| `clientes.cpf_cnpj` (opcional) | Clientes de obra costumam ser empresas. |

Essas mudanças são propostas de refinamento e devem ser validadas com a AS Terraplanagem (seção 7).

### 3.2 Modelo Conceitual (DER)

```mermaid
erDiagram
    USUARIOS ||--o{ CLIENTES : cadastra
    USUARIOS ||--o{ PRODUTOS : possui
    USUARIOS ||--o{ VENDAS : gerencia
    CLIENTES ||--o{ VENDAS : realiza
    VENDAS ||--|{ ITENS_VENDA : contem
    PRODUTOS ||--o{ ITENS_VENDA : compoe
    VENDAS ||--o{ PAGAMENTOS : recebe
```

Um **USUÁRIO** (comerciante) cadastra vários **CLIENTES**, possui vários itens no catálogo (**PRODUTOS**) e gerencia várias **VENDAS**. Cada venda é realizada por um cliente, contém um ou mais **ITENS_VENDA** (cada um referente a um produto) e pode receber zero ou mais **PAGAMENTOS**, usados para quitar vendas a prazo parcial ou totalmente.

### 3.3 Modelo Lógico (tabelas)

**usuarios**

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| nome | VARCHAR(120) | NOT NULL |
| email | VARCHAR(150) | UNIQUE, NOT NULL |
| senha_hash | VARCHAR(255) | NOT NULL |
| telefone | VARCHAR(20) | — |
| criado_em | TIMESTAMP | DEFAULT now() |

**clientes**

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| usuario_id | INTEGER | FK → usuarios.id, NOT NULL |
| nome | VARCHAR(120) | NOT NULL |
| cpf_cnpj | VARCHAR(18) | — |
| telefone | VARCHAR(20) | NOT NULL |
| endereco | VARCHAR(200) | — |
| criado_em | TIMESTAMP | DEFAULT now() |

**produtos** (itens do catálogo: materiais, serviços e locações)

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| usuario_id | INTEGER | FK → usuarios.id, NOT NULL |
| nome | VARCHAR(120) | NOT NULL |
| descricao | TEXT | — |
| tipo | VARCHAR(10) | CHECK IN ('material','servico','locacao'), NOT NULL |
| unidade | VARCHAR(10) | CHECK IN ('m3','carga','hora','diaria','servico'), NOT NULL |
| preco | DECIMAL(10,2) | NOT NULL, CHECK (preco >= 0) |
| controla_estoque | BOOLEAN | NOT NULL, DEFAULT TRUE |
| quantidade_estoque | DECIMAL(10,2) | DEFAULT 0 |
| estoque_minimo | DECIMAL(10,2) | DEFAULT 5 |
| foto_url | VARCHAR(255) | — |
| ativo | BOOLEAN | NOT NULL, DEFAULT TRUE |

**vendas**

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| usuario_id | INTEGER | FK → usuarios.id, NOT NULL |
| cliente_id | INTEGER | FK → clientes.id, NOT NULL |
| tipo | VARCHAR(10) | CHECK IN ('a_vista','a_prazo'), NOT NULL |
| valor_total | DECIMAL(10,2) | NOT NULL |
| status | VARCHAR(15) | CHECK IN ('aberta','parcial','quitada','cancelada'), DEFAULT 'aberta' |
| data_vencimento | DATE | — (usada em vendas a prazo) |
| local_entrega | VARCHAR(200) | — |
| observacao | TEXT | — |
| data_venda | TIMESTAMP | DEFAULT now() |

**itens_venda**

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| venda_id | INTEGER | FK → vendas.id, NOT NULL |
| produto_id | INTEGER | FK → produtos.id, NOT NULL |
| quantidade | DECIMAL(10,2) | NOT NULL, CHECK (quantidade > 0) |
| preco_unitario | DECIMAL(10,2) | NOT NULL |
| subtotal | DECIMAL(10,2) | NOT NULL |

**pagamentos**

| Campo | Tipo | Restrição |
|---|---|---|
| id | SERIAL | PK |
| venda_id | INTEGER | FK → vendas.id, NOT NULL |
| valor | DECIMAL(10,2) | NOT NULL, CHECK (valor > 0) |
| forma_pagamento | VARCHAR(15) | CHECK IN ('pix','dinheiro','transferencia','cartao') |
| data_pagamento | TIMESTAMP | DEFAULT now() |

### 3.4 Script DDL sugerido (PostgreSQL)

```sql
CREATE TABLE usuarios (
    id          SERIAL PRIMARY KEY,
    nome        VARCHAR(120) NOT NULL,
    email       VARCHAR(150) UNIQUE NOT NULL,
    senha_hash  VARCHAR(255) NOT NULL,
    telefone    VARCHAR(20),
    criado_em   TIMESTAMP DEFAULT now()
);

CREATE TABLE clientes (
    id          SERIAL PRIMARY KEY,
    usuario_id  INTEGER NOT NULL REFERENCES usuarios(id),
    nome        VARCHAR(120) NOT NULL,
    cpf_cnpj    VARCHAR(18),
    telefone    VARCHAR(20) NOT NULL,
    endereco    VARCHAR(200),
    criado_em   TIMESTAMP DEFAULT now()
);

CREATE TABLE produtos (
    id                  SERIAL PRIMARY KEY,
    usuario_id          INTEGER NOT NULL REFERENCES usuarios(id),
    nome                VARCHAR(120) NOT NULL,
    descricao           TEXT,
    tipo                VARCHAR(10) NOT NULL
                        CHECK (tipo IN ('material','servico','locacao')),
    unidade             VARCHAR(10) NOT NULL
                        CHECK (unidade IN ('m3','carga','hora','diaria','servico')),
    preco               DECIMAL(10,2) NOT NULL CHECK (preco >= 0),
    controla_estoque    BOOLEAN NOT NULL DEFAULT TRUE,
    quantidade_estoque  DECIMAL(10,2) DEFAULT 0,
    estoque_minimo      DECIMAL(10,2) DEFAULT 5,
    foto_url            VARCHAR(255),
    ativo               BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE vendas (
    id               SERIAL PRIMARY KEY,
    usuario_id       INTEGER NOT NULL REFERENCES usuarios(id),
    cliente_id       INTEGER NOT NULL REFERENCES clientes(id),
    tipo             VARCHAR(10) NOT NULL CHECK (tipo IN ('a_vista','a_prazo')),
    valor_total      DECIMAL(10,2) NOT NULL,
    status           VARCHAR(15) NOT NULL DEFAULT 'aberta'
                     CHECK (status IN ('aberta','parcial','quitada','cancelada')),
    data_vencimento  DATE,
    local_entrega    VARCHAR(200),
    observacao       TEXT,
    data_venda       TIMESTAMP DEFAULT now()
);

CREATE TABLE itens_venda (
    id              SERIAL PRIMARY KEY,
    venda_id        INTEGER NOT NULL REFERENCES vendas(id),
    produto_id      INTEGER NOT NULL REFERENCES produtos(id),
    quantidade      DECIMAL(10,2) NOT NULL CHECK (quantidade > 0),
    preco_unitario  DECIMAL(10,2) NOT NULL,
    subtotal        DECIMAL(10,2) NOT NULL
);

CREATE TABLE pagamentos (
    id               SERIAL PRIMARY KEY,
    venda_id         INTEGER NOT NULL REFERENCES vendas(id),
    valor            DECIMAL(10,2) NOT NULL CHECK (valor > 0),
    forma_pagamento  VARCHAR(15)
                     CHECK (forma_pagamento IN ('pix','dinheiro','transferencia','cartao')),
    data_pagamento   TIMESTAMP DEFAULT now()
);

CREATE INDEX idx_clientes_usuario ON clientes(usuario_id);
CREATE INDEX idx_vendas_cliente   ON vendas(cliente_id);
CREATE INDEX idx_itens_venda      ON itens_venda(venda_id);
CREATE INDEX idx_pagamentos_venda ON pagamentos(venda_id);
```

### 3.5 Cálculo do saldo devedor (RN01)

O saldo é obtido por consulta acumulada, sem campo redundante:

```sql
SELECT c.id,
       c.nome,
       COALESCE(SUM(v.valor_total), 0) - COALESCE(SUM(p.pago), 0) AS saldo_devedor
FROM clientes c
LEFT JOIN vendas v
       ON v.cliente_id = c.id
      AND v.tipo = 'a_prazo'
      AND v.status <> 'cancelada'
LEFT JOIN (
       SELECT venda_id, SUM(valor) AS pago
       FROM pagamentos
       GROUP BY venda_id
) p ON p.venda_id = v.id
WHERE c.id = $1
GROUP BY c.id, c.nome;
```

## 4. Modelagem do sistema

### 4.1 Atores

| Ator | Descrição |
|---|---|
| Comerciante | Responsável pela AS Terraplanagem. Usa o painel interno autenticado. |
| Cliente final | Visitante que consulta o catálogo público, sem login. |
| WhatsApp | Sistema externo acionado por link `wa.me` para o atendimento e a cobrança. |

### 4.2 Casos de uso

```mermaid
flowchart LR
    COM(["Comerciante"])
    CLI(["Cliente final"])
    WA(["WhatsApp"])

    subgraph Sistema["SGCC"]
        UC01["UC01 Autenticar-se"]
        UC02["UC02 Gerenciar catálogo"]
        UC03["UC03 Gerenciar clientes"]
        UC04["UC04 Registrar venda"]
        UC05["UC05 Registrar pagamento"]
        UC06["UC06 Consultar saldo devedor"]
        UC07["UC07 Gerar extrato de cobrança"]
        UC08["UC08 Ver alertas de estoque"]
        UC09["UC09 Consultar histórico"]
        UC10["UC10 Consultar catálogo público"]
        UC11["UC11 Iniciar atendimento"]
    end

    COM --> UC01
    COM --> UC02
    COM --> UC03
    COM --> UC04
    COM --> UC05
    COM --> UC06
    COM --> UC07
    COM --> UC08
    COM --> UC09
    CLI --> UC10
    CLI --> UC11
    UC07 --> WA
    UC11 --> WA
```

| Caso de uso | Ator | Requisito | Descrição resumida |
|---|---|---|---|
| UC01 Autenticar-se | Comerciante | RF08 | Informa e-mail e senha e recebe um token de acesso. |
| UC02 Gerenciar catálogo | Comerciante | RF01 | Cadastra, edita, lista e desativa materiais, serviços e locações. |
| UC03 Gerenciar clientes | Comerciante | RF02 | Cadastra e consulta clientes e seu histórico. |
| UC04 Registrar venda | Comerciante | RF03 | Escolhe o cliente, adiciona itens e define venda à vista ou a prazo. |
| UC05 Registrar pagamento | Comerciante | RF03, RF04 | Lança um pagamento total ou parcial em uma venda a prazo. |
| UC06 Consultar saldo devedor | Comerciante | RF04 | Vê o saldo calculado de um cliente. |
| UC07 Gerar extrato de cobrança | Comerciante | RF05 | Gera o texto do extrato e abre o WhatsApp. |
| UC08 Ver alertas de estoque | Comerciante | RF09 | Lista materiais com estoque no mínimo ou abaixo. |
| UC09 Consultar histórico | Comerciante | RF10 | Filtra vendas e pagamentos por período e cliente. |
| UC10 Consultar catálogo público | Cliente final | RF06 | Navega pelos itens ativos sem login. |
| UC11 Iniciar atendimento | Cliente final | RF07 | Clica no botão e abre o WhatsApp com a mensagem pronta. |

### 4.3 Diagrama de classes (domínio)

```mermaid
classDiagram
    class Usuario {
        +int id
        +String nome
        +String email
        +String senhaHash
        +String telefone
        +autenticar(senha)
    }
    class Cliente {
        +int id
        +String nome
        +String cpfCnpj
        +String telefone
        +String endereco
        +calcularSaldoDevedor()
        +gerarExtrato()
    }
    class Produto {
        +int id
        +String nome
        +String tipo
        +String unidade
        +decimal preco
        +bool controlaEstoque
        +decimal quantidadeEstoque
        +decimal estoqueMinimo
        +bool ativo
        +estoqueBaixo()
    }
    class Venda {
        +int id
        +String tipo
        +decimal valorTotal
        +String status
        +date dataVencimento
        +String localEntrega
        +calcularTotal()
        +calcularSaldo()
        +cancelar()
    }
    class ItemVenda {
        +int id
        +decimal quantidade
        +decimal precoUnitario
        +decimal subtotal
    }
    class Pagamento {
        +int id
        +decimal valor
        +String formaPagamento
        +datetime dataPagamento
    }

    Usuario "1" --> "*" Cliente : cadastra
    Usuario "1" --> "*" Produto : possui
    Usuario "1" --> "*" Venda : gerencia
    Cliente "1" --> "*" Venda : realiza
    Venda "1" *-- "1..*" ItemVenda : contém
    Produto "1" --> "*" ItemVenda : compõe
    Venda "1" *-- "*" Pagamento : recebe
```

### 4.4 Diagrama de sequência: registrar venda a prazo

```mermaid
sequenceDiagram
    actor C as Comerciante
    participant F as Front-end React
    participant A as API Express
    participant B as PostgreSQL

    C->>F: Seleciona cliente, itens e tipo a prazo
    F->>A: POST /api/vendas com token
    A->>A: Valida token e dados
    A->>B: Inicia transação
    A->>B: Insere venda com status aberta
    A->>B: Insere itens da venda
    A->>B: Baixa estoque dos materiais
    A->>B: Confirma transação
    B-->>A: Venda criada
    A-->>F: 201 Created com a venda
    F-->>C: Exibe confirmação e saldo atualizado
```

### 4.5 Diagrama de sequência: extrato de cobrança via WhatsApp

```mermaid
sequenceDiagram
    actor C as Comerciante
    participant F as Front-end React
    participant A as API Express
    participant B as PostgreSQL
    participant W as WhatsApp

    C->>F: Clica em Gerar extrato do cliente
    F->>A: GET /api/clientes/id/extrato
    A->>B: Consulta vendas a prazo e pagamentos
    B-->>A: Movimentações do cliente
    A->>A: Calcula saldo e monta o texto
    A-->>F: Texto do extrato e telefone
    F->>W: Abre link wa.me com a mensagem
    W-->>C: Conversa pronta para enviar
```

Exemplo do texto gerado pelo extrato:

```text
*AS Terraplanagem*
Extrato de Fulano de Tal

Venda 120 (12/09/2026): R$ 1.800,00
  Pago em 20/09/2026: R$ 500,00
Venda 131 (25/09/2026): R$ 950,00

Saldo devedor: R$ 2.250,00
```

### 4.6 Diagrama de estados da venda

```mermaid
stateDiagram-v2
    [*] --> Quitada : venda à vista
    [*] --> Aberta : venda a prazo
    Aberta --> Parcial : pagamento menor que o saldo
    Aberta --> Quitada : pagamento do saldo total
    Parcial --> Parcial : novo pagamento parcial
    Parcial --> Quitada : saldo chega a zero
    Aberta --> Cancelada : cancelamento sem pagamentos
    Quitada --> [*]
    Cancelada --> [*]
```

## 5. Especificação da arquitetura e projeto de software

### 5.1 Visão geral

O sistema segue uma arquitetura **cliente-servidor em camadas**, com front-end e back-end separados e comunicação por API REST em formato JSON. A decisão tecnológica está registrada no **ADR-0001** (React, Node.js, Express e PostgreSQL).

```mermaid
flowchart TB
    subgraph FE["Front-end (React, hospedado na Vercel)"]
        PI["Painel interno (login)"]
        VP["Vitrine pública (sem login)"]
    end

    subgraph BE["Back-end (Node.js + Express, hospedado no Render)"]
        RT["Routes"] --> MW["Middlewares: autenticação e validação"]
        MW --> CT["Controllers"]
        CT --> SV["Services: regras de negócio"]
        SV --> RP["Repositories: acesso a dados"]
    end

    DB[("PostgreSQL")]
    WA["WhatsApp (link wa.me)"]

    PI -->|HTTPS, REST, JSON| RT
    VP -->|HTTPS, REST, JSON| RT
    RP -->|SQL| DB
    PI -.->|abre link| WA
    VP -.->|abre link| WA
```

### 5.2 Camadas e responsabilidades

| Camada | Responsabilidade |
|---|---|
| Apresentação (React) | Telas, formulários, navegação e montagem do link `wa.me`. Não contém regra de negócio. |
| Routes | Define os endpoints e direciona para o controller. |
| Middlewares | Verifica o token (JWT), valida dados de entrada e trata erros de forma padronizada. |
| Controllers | Recebem a requisição, chamam o service e devolvem a resposta HTTP. |
| Services | Concentram as regras de negócio (RN01 a RN08): cálculo do saldo, baixa de estoque, validação de pagamentos e mudança de status. |
| Repositories | Executam as consultas SQL no PostgreSQL. Nenhuma outra camada acessa o banco. |
| Banco de dados | Persistência relacional com integridade por chaves, restrições e transações. |

### 5.3 Tecnologias

| Item | Tecnologia | Observação |
|---|---|---|
| Front-end | React | Aplicação de página única, responsiva. |
| Back-end | Node.js + Express | API REST. |
| Banco de dados | PostgreSQL | Modelo da seção 3. |
| Autenticação | JWT + hash de senha (bcrypt) | Atende ao RF08 e ao RNF04. |
| Implantação | Vercel (front-end) e Render (back-end) | Camadas gratuitas, atendendo ao RNF07. |
| Banco em produção | PostgreSQL gerenciado com camada gratuita | Provedor a definir. |
| Versionamento | Git e GitHub | Regra: 1 Issue = 1 Branch = 1 Pull Request. |
| Testes (previstos) | Jest e Supertest | Unitários e de integração, planejados para o 2º bimestre. |

### 5.4 Especificação da API REST

| Método | Endpoint | Acesso | Requisito |
|---|---|---|---|
| POST | `/api/auth/login` | Público | RF08 |
| GET | `/api/catalogo` | Público | RF06 |
| GET | `/api/produtos` | Autenticado | RF01 |
| POST | `/api/produtos` | Autenticado | RF01 |
| PUT | `/api/produtos/:id` | Autenticado | RF01 |
| PATCH | `/api/produtos/:id/desativar` | Autenticado | RF01 |
| GET | `/api/produtos/estoque-baixo` | Autenticado | RF09 |
| GET | `/api/clientes` | Autenticado | RF02 |
| POST | `/api/clientes` | Autenticado | RF02 |
| GET | `/api/clientes/:id` | Autenticado | RF02, RF10 |
| GET | `/api/clientes/:id/saldo` | Autenticado | RF04 |
| GET | `/api/clientes/:id/extrato` | Autenticado | RF05 |
| POST | `/api/vendas` | Autenticado | RF03 |
| GET | `/api/vendas` | Autenticado | RF10 |
| GET | `/api/vendas/:id` | Autenticado | RF10 |
| POST | `/api/vendas/:id/pagamentos` | Autenticado | RF03, RF04 |
| PATCH | `/api/vendas/:id/cancelar` | Autenticado | RF03 |

O RF07 não exige endpoint próprio: o front-end monta o link `https://wa.me/<telefone>?text=<mensagem>` com o telefone da AS Terraplanagem e o nome do item escolhido.

### 5.5 Telas previstas

| Tela | Acesso | Requisitos |
|---|---|---|
| Login | Público | RF08 |
| Painel inicial (alertas de estoque e resumo de saldos) | Autenticado | RF09, RF04 |
| Catálogo (lista e formulário de item) | Autenticado | RF01 |
| Clientes (lista, detalhe e saldo) | Autenticado | RF02, RF04 |
| Nova venda | Autenticado | RF03 |
| Pagamentos e extrato do cliente | Autenticado | RF03, RF05 |
| Histórico | Autenticado | RF10 |
| Vitrine pública | Público | RF06, RF07 |

### 5.6 Estrutura de pastas proposta

```text
SistemaGestaoComercial/
├── docs/
│   ├── requisitos.md
│   ├── arquitetura.md
│   └── adr/
│       └── ADR-0001.md
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── middlewares/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── config/
│   │   └── app.js
│   ├── db/
│   │   └── migrations/
│   └── tests/
└── frontend/
    └── src/
        ├── pages/
        ├── components/
        ├── services/
        └── App.jsx
```

### 5.7 Decisões de projeto

- **Transações no banco** para operações que alteram várias tabelas (registrar venda, registrar pagamento e cancelar venda), garantindo que estoque, itens e status fiquem consistentes.
- **Valores monetários em DECIMAL**, nunca em ponto flutuante, evitando erros de arredondamento.
- **Validação em duas camadas:** no front-end (experiência do usuário) e no back-end (segurança e integridade).
- **Isolamento por usuário (RN08):** toda consulta filtra por `usuario_id` extraído do token.
- **Respostas de erro padronizadas** (código HTTP e mensagem clara), para o front-end exibir avisos compreensíveis.
- **Catálogo público separado:** o endpoint público devolve apenas campos necessários (nome, tipo, unidade, descrição, foto e, se confirmado, preço), sem dados internos.

## 6. Rastreabilidade

| Requisito | Casos de uso | Endpoints principais | Tabelas |
|---|---|---|---|
| RF01 | UC02 | `/api/produtos` | produtos |
| RF02 | UC03 | `/api/clientes` | clientes |
| RF03 | UC04, UC05 | `/api/vendas`, `/api/vendas/:id/pagamentos` | vendas, itens_venda, pagamentos, produtos |
| RF04 | UC05, UC06 | `/api/clientes/:id/saldo` | vendas, pagamentos |
| RF05 | UC07 | `/api/clientes/:id/extrato` | clientes, vendas, pagamentos |
| RF06 | UC10 | `/api/catalogo` | produtos |
| RF07 | UC11 | (link `wa.me` no front-end) | produtos |
| RF08 | UC01 | `/api/auth/login` | usuarios |
| RF09 | UC08 | `/api/produtos/estoque-baixo` | produtos |
| RF10 | UC09 | `/api/vendas` | vendas, itens_venda, pagamentos, clientes |

## 7. Pontos a confirmar com a AS Terraplanagem

Os itens abaixo foram assumidos com base na descrição do negócio e precisam de validação com o responsável:

1. **Unidades de venda:** os materiais são vendidos por m³, por carga ou por ambos?
2. **Locação de máquinas:** a cobrança é por hora, por diária ou por ambas? Precisa registrar qual máquina e qual operador?
3. **Vendas com vários itens:** uma mesma venda costuma ter mais de um item (por exemplo, material e frete)?
4. **Frete e entrega:** o frete deve ser um item do catálogo ou um campo à parte?
5. **Vencimento:** as vendas a prazo têm data combinada de pagamento?
6. **Preço no catálogo público:** os preços devem aparecer na vitrine ou apenas sob consulta pelo WhatsApp?
7. **Telefone do WhatsApp** que receberá os atendimentos.
8. **Clientes:** são majoritariamente empresas (CNPJ) ou pessoas físicas?
9. **Orçamentos:** a empresa precisa registrar orçamentos de serviços antes da venda? (Não faz parte do escopo atual.)

---

*Documento editado com auxílio de inteligência artificial.*
