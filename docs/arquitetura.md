# Arquitetura

Este documento descreve a arquitetura técnica definida para o SGCC (Sistema de Gestão de Comércio), após a definição oficial da stack pela equipe (ver [ADR-0001](decisoes/ADR-0001-stack-tecnologica.md)).

## Contexto técnico

O Sistema de Gerenciamento e Catálogo Web é um projeto acadêmico (Projeto Integrador II) desenvolvido por uma equipe iniciante em desenvolvimento web, com prazo até 26/11/2026 para a entrega do software completo. A solução precisa atender dois canais de uso — um painel interno para o comerciante e um catálogo público para o cliente final — com baixo custo operacional (hospedagem gratuita) e arquitetura simples o suficiente para ser mantida por uma equipe de 4 pessoas em um semestre. Não há integração com sistemas de pagamento nem com APIs pagas nesta fase; a comunicação com o cliente final ocorre via WhatsApp.

## Componentes

A solução segue uma arquitetura em três camadas:

- **Front-end (React – SPA)**: interface única que atende tanto o painel do comerciante quanto o catálogo digital público.
- **Back-end (API REST – Node.js + Express)**: concentra as regras de negócio (autenticação, estoque, clientes, vendas, saldo devedor) e é a única camada com acesso direto ao banco de dados.
- **Banco de dados (PostgreSQL)**: armazenamento relacional dos dados de usuários, clientes, produtos, vendas e pagamentos.

```mermaid
flowchart TD
    subgraph Usuarios["Usuários"]
        A["Comerciante (painel interno)"]
        B["Cliente final (catálogo público)"]
    end
    subgraph Frontend["Front-end — Render (Static Site)"]
        C["React (SPA)"]
    end
    subgraph Backend["Back-end — Render (Web Service + PostgreSQL)"]
        D["API REST — Node.js + Express"]
        E[("PostgreSQL")]
    end
    F["WhatsApp (link wa.me)"]

    A -->|HTTPS| C
    B -->|HTTPS| C
    C -->|JSON / REST| D
    D -->|SQL| E
    C -->|abre link no clique de compra| F
```

## Integrações

- **WhatsApp**: integração leve via link `wa.me`, sem custo e sem necessidade de API paga — o botão de compra do catálogo monta a URL com uma mensagem pré-formatada contendo os itens escolhidos.
- **Render**: hospedagem do front-end (Static Site), do back-end (Web Service) e do banco PostgreSQL, todos em plano gratuito (ver [ADR-0003](decisoes/ADR-0003-banco-render-e-evolucao-do-modelo-de-dados.md)).

Não há, até o momento, integração com gateways de pagamento, ERPs externos ou serviços de terceiros além dos citados.

## Dados

Os dados tratados pelo sistema envolvem informações de comerciantes (usuários), clientes, produtos, vendas e pagamentos — incluindo dados financeiros (saldo devedor). O acesso ao banco é feito exclusivamente pela API, o que garante um único ponto de validação e controle de integridade. O saldo devedor de um cliente **não é armazenado diretamente**: é calculado a partir da soma das vendas a prazo em aberto (valor interno `fiado`) menos os pagamentos registrados, evitando inconsistência entre tabelas. Dados de clientes seguem os princípios da LGPD (uso restrito à finalidade comercial do comerciante que os cadastrou).

Uma venda pode conter **um ou mais produtos**, cada um com sua própria quantidade e preço unitário — por isso a relação entre vendas e produtos passa por uma tabela associativa (`itens_venda`), em vez de uma venda se referir a um único produto diretamente. Isso é necessário para atender o RF07 (compra com múltiplos itens no catálogo) e o cenário real de uma compra de mercadinho, onde o cliente normalmente leva mais de um produto por vez.

```mermaid
classDiagram
    USUARIOS "(1,1)" -- "(0,n)" CLIENTES : cadastra
    USUARIOS "(1,1)" -- "(0,n)" PRODUTOS : possui
    USUARIOS "(1,1)" -- "(0,n)" VENDAS : gerencia
    CLIENTES "(1,1)" -- "(0,n)" VENDAS : realiza
    VENDAS "(1,1)" -- "(0,n)" ITENS_VENDA : contem
    PRODUTOS "(1,1)" -- "(0,n)" ITENS_VENDA : gera
    VENDAS "(1,1)" -- "(0,n)" PAGAMENTOS : recebe
    VENDAS "(1,1)" -- "(0,n)" PARCELAS_VENDA : agenda
    USUARIOS "(1,1)" -- "(0,n)" DESPESAS : registra
    USUARIOS "(1,1)" -- "(0,n)" PROPOSTAS : emite
    CLIENTES "(0,1)" -- "(0,n)" PROPOSTAS : recebe

    class USUARIOS {
        +int id PK
        +varchar_120 nome
        +varchar_150 email
        +varchar_255 senha_hash
        +varchar_20 telefone
        +timestamp criado_em
    }

    class CLIENTES {
        +int id PK
        +int usuario_id FK
        +varchar_120 nome
        +varchar_20 telefone
        +varchar_200 endereco
        +varchar_18 cpf_cnpj
        +boolean ativo
        +timestamp criado_em
    }

    class PRODUTOS {
        +int id PK
        +int usuario_id FK
        +varchar_120 nome
        +text descricao
        +decimal_10_2 preco
        +decimal_12_2 quantidade_estoque
        +decimal_12_2 estoque_minimo
        +varchar_255 foto_url
        +varchar_10 unidade
        +varchar_10 tipo
        +boolean controla_estoque
        +boolean ativo
        +decimal_12_2 capacidade
    }

    class VENDAS {
        +int id PK
        +int usuario_id FK
        +int cliente_id FK
        +varchar_10 tipo
        +decimal_10_2 valor_total
        +varchar_15 status
        +timestamp data_venda
        +date data_vencimento
        +varchar_200 local_entrega
        +text observacao
    }

    class ITENS_VENDA {
        +int id PK
        +int venda_id FK
        +int produto_id FK
        +decimal_12_2 quantidade
        +decimal_10_2 preco_unitario
        +boolean de_obra
    }

    class PAGAMENTOS {
        +int id PK
        +int venda_id FK
        +decimal_10_2 valor
        +timestamp data_pagamento
        +varchar_15 forma_pagamento
    }

    class PARCELAS_VENDA {
        +int id PK
        +int venda_id FK
        +int numero
        +decimal_12_2 valor
        +date vencimento
    }

    class DESPESAS {
        +int id PK
        +int usuario_id FK
        +varchar_150 descricao
        +varchar_20 categoria
        +decimal_12_2 valor
        +date data_despesa
        +varchar_15 forma_pagamento
        +text observacao
        +timestamp criado_em
    }

    class PROPOSTAS {
        +int id PK
        +int usuario_id FK
        +int cliente_id FK
        +varchar_120 cliente_nome
        +varchar_20 cliente_telefone
        +varchar_150 titulo
        +jsonb itens
        +decimal_12_2 valor_total
        +date validade
        +text condicoes
        +text observacao
        +varchar_12 status
        +timestamp criado_em
    }
```

## Decisões técnicas

A escolha da stack (React + Node.js/Express + PostgreSQL) está registrada e justificada em [ADR-0001 — Escolha da stack tecnológica](decisoes/ADR-0001-stack-tecnologica.md), com os critérios de custo, dificuldade e qualidade considerados. A hospedagem no Render e as mudanças do modelo de dados (parcelas, despesas, propostas, material de obra e arquivamento de clientes) estão em [ADR-0003 — Banco de dados no Render e evolução do modelo de dados](decisoes/ADR-0003-banco-render-e-evolucao-do-modelo-de-dados.md).

A modelagem com tabela `itens_venda` (em vez de um único produto por venda) é uma decisão técnica derivada diretamente do RF07 e não exigiu um ADR próprio, por não alterar escopo, processo ou integração — apenas corrige uma simplificação indevida de uma versão anterior do modelo.

## Riscos

- **Curva de aprendizado**: a equipe é iniciante nas tecnologias escolhidas — mitigação: uso de uma única linguagem (JavaScript) em toda a stack para reduzir a carga cognitiva.
- **Camadas gratuitas de hospedagem**: o Render hiberna a API gratuita após cerca de 15 minutos sem uso, e o primeiro acesso seguinte pode levar cerca de 1 minuto — mitigação: testar o tempo de resposta antes de cada avaliação e, se necessário, migrar para outro provedor gratuito equivalente.
- **Expiração do banco gratuito**: o banco do Render expira em 04/12/2026 — mitigação: antes dessa data, renovar ou criar um banco novo e restaurá-lo com `pg_dump` (passo a passo em `LEIA-ME-DEPLOY.md`).
- **Dependência do WhatsApp Web/App do cliente**: o link `wa.me` depende do cliente ter o WhatsApp instalado — mitigação: exibir também o número de telefone como alternativa manual no catálogo.

## Diagramas e relação com ADRs

Os diagramas de arquitetura e do modelo de dados estão nas seções acima. Qualquer mudança relevante na arquitetura (ex.: troca de banco, inclusão de novo serviço externo) deve gerar um novo ADR em `docs/decisoes/`, referenciando este documento e a seção alterada.
