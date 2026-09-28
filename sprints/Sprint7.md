# Sprint 7

## Período

06/11/2026 a 19/11/2026

## Objetivo

Conectar a solução ao cliente final: entregar o catálogo digital público, acessível sem login (RF06), e o botão de compra que abre o WhatsApp com o pedido já montado (RF07).

## Milestone

Sprint 7 (GitHub)

## Itens planejados

- [x] PBI #62 — Visualizar os produtos em um catálogo digital público (RF06)
  - [x] Implementar endpoint público do catálogo
  - [x] Criar página pública de catálogo (vitrine)
  - [x] Testar responsividade do catálogo em celular (RNF02)
- [x] PBI #63 — Iniciar a compra pelo catálogo abrindo o WhatsApp com mensagem pronta (RF07)
  - [x] Implementar seleção de produtos no catálogo (carrinho simples)
  - [x] Implementar geração do link wa.me com os itens escolhidos
  - [x] Testar abertura do WhatsApp em diferentes dispositivos (Android, iOS, desktop)

## Responsáveis

| Pessoa | Frente |
|---|---|
| Luis Britto | Integração, front-end do catálogo e link do WhatsApp |
| João Lucas | Front-end (vitrine e carrinho) |
| Cauã Medeiros | Back-end (endpoint público do catálogo) |
| Fernanda Moraes | Testes e validação |



## Entregas

- Endpoint público `GET /catalogo/:usuarioId`, sem autenticação, que retorna a loja e os produtos com estoque disponível.
- Página pública `/catalogo/:usuarioId`, com vitrine de produtos, seleção de quantidades e total calculado.
- Botão "Finalizar pedido no WhatsApp", que abre o WhatsApp do comerciante com uma mensagem contendo itens, quantidades e total.
- Link do catálogo exibido no painel interno, com botão para copiar e compartilhar com os clientes.
- Produtos com estoque zerado não aparecem no catálogo público.

## Issues concluídas

- Tasks da Sprint 7: #76, #77, #79, #80 

Ficam abertos até a conclusão dos testes: PBIs #62 e #63 e Features RF06 (#18) e RF07 (#19).

## Pull requests aceitos

- `feature/sprint7-catalogo-whatsapp` → `main` — *(preencher com o link do PR após o merge)*

## Evidências

- Prints do catálogo público (loja "Caua Medeiros", produto "Aterro", total R$ 400,00) e do WhatsApp aberto com a mensagem do pedido.
- Teste manual em ambiente local: catálogo carregado em aba sem login e link do WhatsApp aberto corretamente.

## Impedimentos

- **Bug de ordem de rotas no back-end.** Ao abrir o catálogo sem login, a API respondia "Token não informado". A rota pública estava registrada depois das rotas protegidas, e o middleware de autenticação destas interceptava a requisição antes de ela chegar ao catálogo. Corrigido registrando as rotas públicas antes das protegidas em `backend/src/index.js`.
- **Telefone do comerciante.** O número de destino do WhatsApp é o telefone do comerciante, que é opcional no cadastro. Sem ele, o link abre sem destinatário. Foi necessário preencher o telefone do usuário de teste. Fica como ponto de melhoria: tornar o telefone obrigatório no cadastro.
- **Deploy em produção** ainda não realizado; o sistema foi validado apenas em ambiente local.

## Retrospectiva

Práticas eficientes, boa comunicação, ferramentas que ajudaram e metas alcançadas.

## Próximas ações

- Concluir os testes pendentes do catálogo (celular) e do WhatsApp (Android, iOS, desktop), e então fechar os PBIs #62 e #63 e as Features RF06 e RF07.
- Sprint 8: histórico de vendas e de clientes (RF10), testes finais e ajustes.
- Melhorar o visual e a responsividade das telas (RNF01 e RNF02), hoje apenas funcionais.
- Tornar o telefone obrigatório no cadastro do comerciante.
- Realizar o deploy em produção (Vercel e Render/Railway).
