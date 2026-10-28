# Sprint 7 — Planning e Review

---

# Template de reunião — Sprint Planning (Sprint 7)

## Data
2026-11-06

## Participantes
- Luis Britto — Integração, front-end do catálogo e link do WhatsApp
- João Lucas — Front-end (vitrine e carrinho)
- Cauã Medeiros — Back-end (endpoint público do catálogo)
- Fernanda Moraes — Testes e validação

## Pauta
- **Período da sprint:** 2026-11-06 a 2026-11-19
- **Objetivo:** conectar a solução ao cliente final: catálogo digital público, acessível sem login (RF06), e botão de compra que abre o WhatsApp com o pedido montado (RF07).
- **Itens candidatos:**
  - PBI #62 — Catálogo digital público (RF06): endpoint público, página pública (vitrine) e teste de responsividade em celular (RNF02).
  - PBI #63 — Compra pelo catálogo via WhatsApp com mensagem pronta (RF07): seleção de produtos (carrinho simples), geração do link `wa.me` e teste de abertura do WhatsApp em Android, iOS e desktop.

## Decisões
- Os PBIs #62 e #63, com suas Tasks, compõem o escopo comprometido da sprint.
- O catálogo é público, sem autenticação.

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Luis Britto | Integração, front-end do catálogo e link do WhatsApp | 2026-11-19 |
| João Lucas | Front-end da vitrine e do carrinho | 2026-11-19 |
| Cauã Medeiros | Endpoint público do catálogo | 2026-11-19 |
| Fernanda Moraes | Testes de responsividade (celular) e de abertura do WhatsApp (Android, iOS, desktop) | 2026-11-19 |

## Impedimentos
- Pendência herdada: deploy em produção ainda não realizado (sistema validado só localmente).
- Pendência herdada da Sprint 6: testes formais de RF02, RF04 e RF05, e confirmação do `navigator.clipboard` após o deploy.

## Links
- Milestone: Sprint 7 (GitHub)
- PBIs: #62 e #63
- Features: RF06 (#18) e RF07 (#19)

---

# Template de reunião — Sprint Review (Sprint 7)

## Data
2026-11-19

## Participantes
- Luis Britto — Integração, front-end do catálogo e link do WhatsApp
- João Lucas — Front-end (vitrine e carrinho)
- Cauã Medeiros — Back-end (endpoint público do catálogo)
- Fernanda Moraes — Testes e validação

## Pauta
- Revisão do objetivo: catálogo público (RF06) e compra via WhatsApp (RF07).
- Revisão dos PBIs #62 e #63.
- Próximas ações.

## Decisões
- **Itens marcados como concluídos:** todos os itens de #62 e #63, incluindo os testes de responsividade e de abertura do WhatsApp.
- **PBIs e Features ainda abertos:** o documento mantém abertos os PBIs #62 e #63 e as Features RF06 (#18) e RF07 (#19) até a conclusão dos testes. Isso diverge dos itens de teste marcados como feitos; **confirmar o status real**.
- **Entregas aceitas:**
  - Endpoint público `GET /catalogo/:usuarioId`, sem autenticação, com a loja e os produtos em estoque.
  - Página pública `/catalogo/:usuarioId`, com vitrine, seleção de quantidades e total calculado.
  - Botão "Finalizar pedido no WhatsApp", que abre o WhatsApp do comerciante com itens, quantidades e total.
  - Link do catálogo no painel interno, com botão para copiar e compartilhar.
  - Produtos com estoque zerado não aparecem no catálogo público.
- **Retrospectiva:** não preenchida no documento da sprint (permanece o texto-modelo).

## Encaminhamentos
| Responsável | Ação | Prazo |
|---|---|---|
| Fernanda Moraes | Concluir os testes do catálogo (celular) e do WhatsApp (Android, iOS, desktop); depois fechar PBIs #62 e #63 e Features RF06 e RF07 | A definir |
| Equipe | Sprint 8: histórico de vendas e de clientes (RF10), testes finais e ajustes | Sprint 8 |
| Equipe | Melhorar o visual e a responsividade das telas (RNF01 e RNF02), hoje apenas funcionais | Sprint 8 |
| Equipe | Tornar o telefone obrigatório no cadastro do comerciante | Sprint 8 |
| Equipe | Fazer o deploy em produção (Vercel e Render/Railway) | A definir |

## Impedimentos
- **Bug de ordem de rotas no back-end:** sem login, a API respondia "Token não informado", pois a rota pública estava registrada depois das protegidas. Corrigido registrando as rotas públicas antes das protegidas em `backend/src/index.js`.
- **Telefone do comerciante:** o destino do WhatsApp é o telefone do comerciante, opcional no cadastro; sem ele o link abre sem destinatário. O telefone do usuário de teste foi preenchido e o telefone obrigatório ficou como melhoria.
- **Deploy em produção** ainda não realizado; sistema validado só em ambiente local.

## Links
- Issues concluídas: Tasks #76, #77, #79 e #80
- Abertos até os testes: PBIs #62 e #63 e Features RF06 (#18) e RF07 (#19)
- Pull request: `feature/sprint7-catalogo-whatsapp → main` — *(link a preencher após o merge)*
- Evidências: prints do catálogo público (loja "Caua Medeiros", produto "Aterro", total R$ 400,00) e do WhatsApp com a mensagem do pedido; teste manual local com catálogo em aba sem login e link do WhatsApp aberto corretamente
