# Sistema de Gestão Comercial
**Documento de Especificação de Software - Versão 1.0**

---

### Informações do Projeto
* **Instituição:** Centro Universitário de Brasília (CEUB)
* **Curso:** Tecnólogo em Análise e Desenvolvimento de Sistemas
* **Disciplina:** Projeto Integrador II
* **Orientadora:** Profa. Adriana Falcomer
* **Local e Data:** Brasília, setembro de 2026

### Equipe
| Matrícula | Nome |
| :--- | :--- |
| 22605421 | João Lucas Trindade Diniz |
| 22553411 | Cauã Medeiros Alegre |
| 22553336 | Luís Otávio Da Costa Britto |
| 22504037 | Fernanda Moraes Soares |

---

## Sumário
1. [Introdução](#1-introdução)
2. [Problema](#2-problema)
3. [Justificativa](#3-justificativa)
4. [Público-alvo](#4-público-alvo)
5. [Proposta de Solução](#5-proposta-de-solução)
6. [Requisitos Funcionais](#6-requisitos-funcionais)
7. [Requisitos Não Funcionais](#7-requisitos-não-funcionais)
8. [Atendimento aos Critérios da Disciplina](#8-atendimento-aos-critérios-da-disciplina)
9. [Termo de Anuência](#9-termo-de-anuência)
10. [Roadmap Resumido](#10-roadmap-resumido)

---

## 1. Introdução

Este documento apresenta a especificação inicial do **Sistema de Gestão Comercial**, desenvolvido na disciplina de Projeto Integrador II. O sistema é uma aplicação web voltada a pequenos comerciantes, que reúne em um só lugar o controle de produtos, de clientes, de vendas à vista e a prazo (fiado) e de cobrança, além de uma vitrine pública para o cliente final.

O documento descreve o problema, a justificativa, o público-alvo, a proposta de solução e os requisitos funcionais e não funcionais. Ele é a **Versão 1 do Documento de Software**, um documento inicial para análise e ajustes, e complementa o relatório de gestão do projeto (roadmap e sprints), que já foi entregue.

* **Escopo:** O sistema cobre autenticação do comerciante, cadastro de produtos e clientes, registro de vendas, cálculo do saldo devedor, geração de extrato de cobrança para WhatsApp, catálogo público com botão de compra via WhatsApp e histórico de movimentações.
* **Fora do Escopo:** Ficam fora do escopo desta versão pagamentos online, emissão de nota fiscal e aplicativo móvel nativo.

---

## 2. Problema

Muitos pequenos comerciantes locais, como MEIs, mercadinhos, lojas de bairro e profissionais autônomos, controlam estoque, clientes e vendas fiadas em cadernos, planilhas soltas ou apenas de memória. Esse modo de trabalho gera dificuldades recorrentes:

* **Controle do fiado:** O saldo devedor de cada cliente é calculado à mão, o que causa erros, esquecimentos e discussões sobre valores e pagamentos parciais.
* **Cobrança desorganizada:** Não há um extrato claro para enviar ao cliente, e a cobrança acaba sendo feita de forma improvisada.
* **Estoque sem acompanhamento:** O comerciante percebe a falta de um produto apenas quando ele acaba.
* **Pouca visibilidade para o cliente final:** Sem um catálogo digital, o comerciante depende de divulgação informal para mostrar o que vende.
* **Falta de histórico:** Sem registro das movimentações, é difícil saber quanto entrou, quanto está a receber e quem são os clientes mais frequentes.

> **[PREENCHER]** Incluir aqui o relato ou dado coletado com o comerciante real atendido: nome do comércio, como controla o fiado hoje, quantos clientes têm fiado, etc.

---

## 3. Justificativa

O fiado é uma prática comum e muito importante no comércio de bairro, porque fideliza clientes, mas sua gestão manual compromete a saúde financeira de negócios que já operam com margens pequenas. Uma ferramenta simples, acessível pelo navegador do celular e integrada ao WhatsApp, canal que comerciantes e clientes já usam no dia a dia, reduz o custo de adoção e não exige treinamento técnico.

Do ponto de vista acadêmico, o projeto permite aplicar de forma integrada engenharia de requisitos, modelagem de dados relacional, arquitetura em camadas, desenvolvimento web e práticas ágeis (Scrum, GitHub Projects, pull requests e ADRs), atendendo às Atividades Curriculares de Extensão (ACEs) ao entregar uma solução para uma organização real.

---

## 4. Público-alvo

* **Usuário Principal (Comerciante):** Pequeno comerciante, MEI ou profissional autônomo que vende produtos, concede fiado e precisa controlar estoque e cobranças. *Perfil esperado:* pouca familiaridade com sistemas de gestão, uso frequente de celular e de WhatsApp.
* **Usuário Secundário (Cliente Final):** Consumidor que acessa o catálogo digital sem login, consulta produtos e inicia a compra pelo WhatsApp.
* **Organização Beneficiada:** **[PREENCHER]** nome do comércio/MEI parceiro, segmento e localização, formalizada por meio do Termo de Anuência assinado.

---

## 5. Proposta de Solução

Sistema web responsivo, dividido em duas partes:

1. **Painel Interno (comerciante, com login):** cadastro e listagem de produtos, cadastro de clientes, registro de vendas à vista e fiadas, controle de pagamentos parciais, cálculo dinâmico do saldo devedor, extrato de cobrança formatado para envio por WhatsApp, alertas de estoque baixo e histórico de movimentações.
2. **Vitrine Pública (cliente final, sem login):** catálogo digital dos produtos com botão de compra que abre o WhatsApp do comerciante com a mensagem pronta, por meio de link `wa.me`.

### Decisões Técnicas e Arquitetura
* **Decisões Técnicas (ADR-0001):** Front-end em React, back-end em Node.js com Express e banco de dados relacional PostgreSQL, em arquitetura em camadas, com implantação em nuvem (Vercel/Render).
* **Regra Central de Negócio:** O saldo devedor de cada cliente não é armazenado como um campo fixo: ele é calculado por consultas acumuladas sobre as vendas fiadas e os pagamentos registrados, evitando dados redundantes e inconsistentes.
* **Entidades Principais do Modelo de Dados:** usuários, clientes, produtos, vendas e pagamentos (`USUÁRIO 1:N PRODUTO`, `USUÁRIO 1:N CLIENTE`, `CLIENTE 1:N VENDA`).

---

## 6. Requisitos Funcionais

| Código | Requisito | Descrição |
| :--- | :--- | :--- |
| **RF01** | Gestão de produtos | O comerciante cadastra, edita e lista produtos com nome, preço e quantidade em estoque. |
| **RF02** | Gestão de clientes | O comerciante cadastra e consulta clientes com nome e telefone para contato. |
| **RF03** | Registro de vendas | O comerciante registra vendas à vista ou fiadas, associadas a um cliente e a produtos, e registra pagamentos (inclusive parciais). |
| **RF04** | Cálculo do saldo devedor | O sistema calcula dinamicamente o saldo de cada cliente a partir das vendas fiadas e dos pagamentos. |
| **RF05** | Extrato de cobrança | O sistema gera um extrato do cliente em texto formatado, pronto para envio por WhatsApp. |
| **RF06** | Catálogo público | Qualquer pessoa visualiza os produtos disponíveis, sem necessidade de login. |
| **RF07** | Compra via WhatsApp | Um botão no catálogo abre o WhatsApp do comerciante com a mensagem do pedido, por link `wa.me`. |
| **RF08** | Autenticação | O comerciante acessa o painel interno mediante login e senha. |
| **RF09** | Alerta de estoque baixo | O sistema avisa o comerciante quando um produto atinge quantidade mínima definida. |
| **RF10** | Histórico de movimentações | O sistema mantém e exibe o histórico de vendas, pagamentos e demais movimentações. |

---

## 7. Requisitos Não Funcionais

| Código | Categoria | Descrição |
| :--- | :--- | :--- |
| **RNF01** | Usabilidade | A interface deve ser simples e utilizável por pessoas sem experiência com sistemas de gestão. |
| **RNF02** | Responsividade | O catálogo e o painel devem funcionar bem em celulares, tablets e computadores. |
| **RNF03** | Segurança | Senhas armazenadas com hash, comunicação por HTTPS e rotas do painel protegidas por autenticação. |
| **RNF04** | Desempenho | As principais consultas e telas devem responder em tempo adequado para uso no balcão (meta a definir, por exemplo até 3 segundos). |
| **RNF05** | Disponibilidade | A aplicação deve estar implantada em nuvem e acessível pela internet. |
| **RNF06** | Integridade dos dados | Os valores financeiros devem ser consistentes: o saldo é derivado das movimentações, sem armazenamento redundante. |
| **RNF07** | Manutenibilidade | Código versionado no GitHub, com a regra 1 Issue = 1 Branch = 1 Pull Request e decisões registradas em ADRs. |

---

## 8. Atendimento aos Critérios da Disciplina

* **Inovação:** A solução propõe uma melhoria incremental em um processo muito comum: substitui o caderno de fiado por um cálculo automático do saldo devedor e por um extrato pronto para WhatsApp, o que reduz erros, agiliza a cobrança e ajuda o comerciante a reter clientes. A vitrine pública conecta o catálogo ao atendimento por WhatsApp, sem exigir cadastro do cliente.
* **Potencial para uso diversificado das tecnologias:** O projeto combina front-end React, API REST em Node.js/Express, banco relacional PostgreSQL, implantação em nuvem (Cloud Computing) e integração com mensageria por meio do WhatsApp. Como evolução futura, o histórico de movimentações pode alimentar recursos de análise, como previsão de reposição de estoque e identificação de clientes com maior risco de inadimplência (Machine Learning), e a geração de mensagens de cobrança personalizadas (IA generativa). *Esses itens são propostas de evolução e não fazem parte do escopo desta versão.*
* **Impacto social:** O sistema atende diretamente **[PREENCHER: nome do comércio/MEI parceiro]**, organização real, em cumprimento às ACEs. Os benefícios esperados são: maior controle financeiro do pequeno comerciante, redução de perdas por fiado não cobrado, relação mais transparente com o cliente e acesso a uma ferramenta digital gratuita e simples, que normalmente é inacessível a negócios desse porte. **[PREENCHER]** Acrescentar indicadores que serão acompanhados, como tempo gasto na cobrança ou número de clientes cadastrados.
* **Interdisciplinaridade:** A solução une áreas além da computação:
  * *Administração e Finanças:* fluxo de caixa, inadimplência, controle de estoque;
  * *Contabilidade Básica:* registro de movimentações e saldos;
  * *Comunicação:* mensagens de cobrança claras e respeitosas e vitrine de produtos;
  * *Direito do Consumidor e Proteção de Dados:* tratamento de dados pessoais de clientes conforme a LGPD;
  * *Empreendedorismo:* apoio à sustentabilidade do pequeno negócio.
  * *Computação:* integra engenharia de software, banco de dados, redes e interface com o usuário.

---

## 9. Termo de Anuência

O Termo de Anuência assinado pela organização parceira acompanha este documento como anexo. 

> **[PREENCHER]** Anexar o arquivo ou colar o link aqui.

---

## 10. Roadmap Resumido

| Marco | Período | Foco |
| :--- | :--- | :--- |
| **1. Concepção** | Até 10/09/2026 | Termo de Anuência e Documento de Software |
| **2. Arquitetura e Dados** | 11/09 a 08/10/2026 | DER, modelo lógico, arquitetura e ADR-0001 |
| **3. Painel Interno (MVP)** | 09/10 a 22/10/2026 | RF01, RF02, RF08, RF09 |
| **4. Núcleo Financeiro** | 23/10 a 05/11/2026 | RF03, RF04, RF05 |
| **5. Vitrine Pública** | 06/11 a 19/11/2026 | RF06, RF07 |
| **6. Encerramento e Homologação** | 20/11 a 03/12/2026 | RF10, testes finais, implantação e relatório de extensão |