# Sprint 7 — Catálogo digital público (RF06) + Botão de compra via WhatsApp (RF07)

## Onde colocar

Sobrescreva:
- `backend/src/index.js`
- `frontend/src/App.jsx`
- `frontend/src/pages/Painel.jsx`

Adicione (novos):
- `backend/src/routes/catalogo.js`
- `frontend/src/services/catalogo.js`
- `frontend/src/pages/Catalogo.jsx`

Nenhuma dependência nova — não precisa rodar `npm install`.

## ⚠️ Um requisito de dados que você precisa garantir antes de testar

O link do WhatsApp usa o **telefone do comerciante** (não do cliente) — é o número que recebe o pedido. Mas o cadastro do comerciante (`POST /cadastro`, lá do RF08) tem o campo `telefone` como **opcional**. Se o usuário de teste que você já tem cadastrado não tiver telefone salvo, o link do WhatsApp vai abrir sem número de destino.

**Solução rápida para testar agora:** rode no banco (via `psql` ou o painel do Neon):
```sql
UPDATE usuarios SET telefone = '61999999999' WHERE email = 'teste@sgcc.com';
```
(troque pelo e-mail do seu usuário de teste e por um número de verdade se quiser testar o envio de fato)

## Como testar

1. Rode back-end e front-end normalmente.
2. Logue no painel — agora deve aparecer uma caixa azul com o **link do seu catálogo** e um botão "Copiar link".
3. Copie esse link e abra em **outra aba, sem estar logado** (ou numa aba anônima) — isso simula o cliente final. Confirme que a página carrega os produtos **sem pedir login**.
4. Na página do catálogo, use os botões "+"/"-" para adicionar produtos ao carrinho.
5. Confira se o total é calculado corretamente conforme você adiciona itens.
6. Clique em **"Finalizar pedido no WhatsApp"** — deve abrir uma nova aba do WhatsApp Web (ou tentar abrir o app, se testar no celular) com uma mensagem já preenchida, listando os itens e o total.
7. Teste também em uma tela estreita (redimensione o navegador, ou abra pelo celular) para conferir a responsividade (RNF02) — a barra de total/finalizar deve ficar fixa embaixo da tela (`position: sticky`).

## Mapeamento para as Tasks (ainda não criadas — crie agora, se ainda não existirem)

| Task | Arquivo(s) |
|---|---|
| Implementar endpoint público do catálogo | `backend/src/routes/catalogo.js` |
| Criar página pública de catálogo (vitrine) | `frontend/src/pages/Catalogo.jsx` |
| Testar responsividade do catálogo em celular (RNF02) | *(a testar por vocês)* |
| Implementar seleção de produtos no catálogo (carrinho simples) | `frontend/src/pages/Catalogo.jsx` (mesmo arquivo cobre as duas Tasks do RF07) |
| Implementar geração do link wa.me com os itens escolhidos | `frontend/src/pages/Catalogo.jsx` |
| Testar abertura do WhatsApp em diferentes dispositivos | *(a testar por vocês, idealmente em Android, iOS e desktop)* |

## Sugestão de commits

```bash
git add backend/src/routes/catalogo.js backend/src/index.js
git commit -m "feat: endpoint público do catálogo digital (RF06)"

git add frontend/src/pages/Catalogo.jsx frontend/src/services/catalogo.js frontend/src/App.jsx
git commit -m "feat: página pública do catálogo com carrinho e botão de compra via WhatsApp (RF06, RF07)"

git add frontend/src/pages/Painel.jsx
git commit -m "feat: exibir e copiar link do catálogo no painel do comerciante"

git push origin <sua-branch>
```

## Observação técnica

O endpoint `/catalogo/:usuarioId` só retorna produtos com `quantidade_estoque > 0` — um produto zerado não aparece na vitrine pública, mesmo que ainda exista no cadastro do comerciante. Isso evita que o cliente final tente comprar algo indisponível.
