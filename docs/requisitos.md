# Requisitos

Este documento registra os requisitos do projeto SGCC (Sistema de Gestão de Comércio e Cobrança).

## Visão do produto

O SGCC é uma aplicação web que entrega a pequenos vendedores e comerciantes autônomos um painel simples para controlar estoque, clientes e vendas fiadas, e a seus clientes um catálogo digital público integrado ao WhatsApp para consulta de produtos e início de compra. O resultado acadêmico esperado é a entrega de um software funcional, com front-end, back-end e banco de dados, construído de forma incremental via Scrum. O recorte coberto por este repositório vai do planejamento (Artefato 1) até a entrega do software completo (Artefato 4) e sua apresentação para a comunidade parceira.

## Público-alvo

- **Comerciante (usuário principal)**: pequenos vendedores e comerciantes autônomos do setor privado (mercearias, lojas de bairro, revendedores, ambulantes) que hoje usam cadernos ou planilhas e vendem parte de sua produção/estoque fiado.
- **Cliente final (usuário secundário)**: cliente do comerciante, que acessa o catálogo digital público sem necessidade de login para visualizar produtos e iniciar uma compra via WhatsApp.
- **Professora e comitê avaliador**: acompanham o projeto pelas evidências registradas neste repositório (issues, pull requests, relatórios de sprint, documentos).

## Problema

Pequenos vendedores e comerciantes autônomos sofrem com o descontrole financeiro ao gerenciar vendas, estoque e fiados em cadernos ou planilhas. Além disso, perdem tempo enviando fotos de produtos individualmente no WhatsApp a cada cliente interessado, e os sistemas comerciais do mercado (ERPs) são caros e complexos demais para a realidade e o orçamento desse público.

## Objetivos

- Reduzir a inadimplência dos comerciantes usuários, por meio do cálculo automático de saldo devedor e da geração rápida de extratos de cobrança.
- Aumentar a conversão de vendas do comerciante, disponibilizando um catálogo digital acessível 24 horas por dia, sem depender do envio manual de fotos.
- Entregar, até 26/11/2026, um software completo (Artefato 4) que substitua o controle em cadernos/planilhas por um único painel de estoque, clientes e vendas.

*(Metas de curto prazo por sprint/milestone estão detalhadas em `sprints/` e nas milestones do GitHub Project.)*

## Requisitos funcionais

| ID | Descrição | Issue |
|---|---|---|
| RF01 | Cadastrar produtos no estoque (nome, preço, quantidade, foto). | a criar |
| RF02 | Cadastrar clientes com dados de contato e histórico de compras. | a criar |
| RF03 | Registrar vendas à vista ou fiadas, vinculadas a um cliente. | a criar |
| RF04 | Calcular e exibir automaticamente o saldo devedor de cada cliente. | a criar |
| RF05 | Gerar um extrato de cobrança para envio via WhatsApp. | a criar |
| RF06 | Exibir um catálogo digital público com os produtos disponíveis. | a criar |
| RF07 | Permitir que o cliente final inicie uma compra pelo catálogo, abrindo o WhatsApp com mensagem pré-formatada. | a criar |
| RF08 | Autenticar o comerciante (login) para acesso ao painel interno. | a criar |
| RF09 | Emitir alertas quando o estoque de um produto estiver baixo. | a criar |
| RF10 | Permitir consultar o histórico de vendas e de clientes. | a criar |

## Requisitos não funcionais

| ID | Descrição | Issue |
|---|---|---|
| RNF01 | Usabilidade: interface simples, utilizável sem treinamento prévio, adequada a usuários com baixo letramento digital. | a criar |
| RNF02 | Responsividade: a aplicação deve funcionar corretamente em celular e desktop. | a criar |
| RNF03 | Desempenho: o catálogo digital deve carregar em, no máximo, 3 segundos em conexão padrão. | a criar |
| RNF04 | Segurança: os dados de clientes e vendas devem ser protegidos, em conformidade com a LGPD. | a criar |
| RNF05 | Disponibilidade: o catálogo digital deve estar acessível 24 horas por dia, 7 dias por semana. | a criar |
| RNF06 | Portabilidade: aplicação 100% web, sem necessidade de instalação local. | a criar |
| RNF07 | Custo: a solução deve manter custo operacional zero durante o semestre, usando camadas gratuitas de hospedagem. | a criar |

## Critérios de aceitação

Cada requisito terá seus critérios de aceitação detalhados na issue correspondente (formulário `requisito.yml`), no formato observável e testável (ex.: "dado que o comerciante cadastrou uma venda fiada, quando o cliente faz um pagamento parcial, então o saldo devedor exibido é reduzido no valor pago"). Um requisito só é considerado com Definition of Done atingida quando a issue está fechada, o pull request foi revisado e aprovado, e a evidência de validação foi registrada no relatório da sprint correspondente.

## Dependências

- **Acesso ao GitHub Enterprise Campus-CEUB**: liberação institucional solicitada e ainda pendente de confirmação; bloqueia a criação de issues/Project.
- **Definição da stack tecnológica**: concluída — ver [ADR-0001](decisoes/ADR-0001-stack-tecnologica.md).
- **Termo de Anuência com a comunidade parceira**: concluído e registrado em `entregas/`.
- **Hospedagem gratuita (Vercel, Render/Railway)**: dependência externa de disponibilidade das camadas gratuitas desses serviços.

## Riscos e rastreabilidade para issues

- RF07 e RF05 dependem do comportamento do WhatsApp em diferentes dispositivos do cliente final; risco de inconsistência de experiência entre Android, iOS e desktop — mitigar exibindo também o número de telefone como alternativa.
- RNF04 (LGPD) exige atenção redobrada ao desenhar o cadastro de clientes; qualquer decisão sobre como os dados serão tratados deve ser registrada como ADR.
- Todos os requisitos acima devem ser migrados para issues usando o formulário `requisito.yml` assim que o acesso ao GitHub for liberado, vinculando-os à milestone da sprint em que serão desenvolvidos, para manter a rastreabilidade exigida pela rubrica de avaliação.

