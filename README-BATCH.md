# Lote de código — resto da Sprint 5 + Sprint 6 completa

## Onde colocar

Extraia dentro do repositório, **sobrescrevendo**:
- `backend/src/index.js`
- `backend/src/routes/produtos.js`
- `frontend/src/App.jsx`
- `frontend/src/pages/Produtos.jsx`
- `frontend/src/pages/Painel.jsx`

E **adicionando** (arquivos novos):
- `backend/src/routes/clientes.js`
- `backend/src/routes/vendas.js`
- `backend/src/routes/pagamentos.js`
- `frontend/src/services/clientes.js`
- `frontend/src/services/vendas.js`
- `frontend/src/pages/Clientes.jsx`
- `frontend/src/pages/Vendas.jsx`
- `frontend/src/components/AlertaEstoque.jsx`

O `frontend/src/services/produtos.js` também foi atualizado (ganhou `atualizarProduto` e `excluirProduto`) — sobrescreva também.

Nenhuma dependência nova foi adicionada, então não precisa rodar `npm install` de novo.

## O que cada coisa cobre (mapeamento para as Tasks/issues)

| Arquivo | RF | Task(s) cobertas |
|---|---|---|
| `backend/src/routes/produtos.js` (atualizado) | RF01, RF09 | #48 (edição), #49 (exclusão), #55 (lógica de estoque baixo no back-end) |
| `frontend/src/pages/Produtos.jsx` (atualizado) | RF01 | #47 (botão voltar), #48 (edição), #49 (exclusão) |
| `backend/src/routes/clientes.js` | RF02, RF04, RF05 | endpoints de clientes, saldo devedor, extrato |
| `frontend/src/pages/Clientes.jsx` | RF02, RF04, RF05 | #51 (formulário cliente), exibição de saldo, geração de extrato |
| `backend/src/routes/vendas.js` | RF03 | endpoint de registro de venda (múltiplos itens) e listagem |
| `frontend/src/pages/Vendas.jsx` | RF03 | formulário de registro de venda |
| `backend/src/routes/pagamentos.js` | RF04 | registro de pagamento / quitação de venda fiada |
| `frontend/src/components/AlertaEstoque.jsx` | RF09 | #56 (componente visual de alerta dedicado) |
| `frontend/src/pages/Painel.jsx` (atualizado) | — | navegação entre as telas + alerta no topo |

**Ainda não cobertas por este lote** (ficam para quando chegar a Sprint 6/7 de verdade, ou se quiser adiantar depois): `frontend/src/services/produtos.js` → método já incluído; testes manuais (Tasks #50, #53, #57 — dependem de vocês rodarem e conferirem); RF05 front-end usa `navigator.clipboard`, que exige HTTPS ou `localhost` para funcionar (funciona em dev, mas confirme no deploy).

## Como testar (roteiro sugerido)

1. Rode back-end e front-end normalmente (`npm run dev` nos dois).
2. Login → Produtos: cadastre 2-3 produtos com estoques diferentes (um deles com estoque igual ou menor que o mínimo, pra ver o alerta).
3. Volte ao Painel: confira se o **alerta de estoque baixo** aparece no topo.
4. Vá em **Clientes**: cadastre um cliente.
5. Vá em **Vendas**: registre uma venda **fiado** com 2 produtos diferentes para esse cliente.
6. Volte em **Produtos**: confira se o estoque dos produtos vendidos diminuiu.
7. Volte em **Clientes**: confira se o **saldo devedor** do cliente aparece corretamente (deve bater com o valor da venda).
8. Clique em **"Gerar extrato"**: deve copiar um texto para a área de transferência — cole em qualquer lugar pra conferir o conteúdo.
9. Clique em **"Registrar pagamento"**: informe o ID da venda (aparece implicitamente — se precisar, consulte via `GET /vendas` ou anote o ID retornado ao criar) e um valor igual ao total da venda.
10. Volte em **Clientes**: o saldo devedor deve ter zerado, e a venda deve aparecer como "Quitado" na tela de Vendas.
11. Registre também uma venda **à vista**, e confira que ela não afeta nenhum saldo devedor.

## Sobre commits

Como isso cobre várias Tasks de uma vez, sugiro **não** um commit gigante só. Um jeito organizado:

```bash
git add backend/src/routes/produtos.js frontend/src/pages/Produtos.jsx frontend/src/services/produtos.js
git commit -m "feat: edição e exclusão de produtos, alerta de estoque baixo (RF01, RF09)"

git add backend/src/routes/clientes.js frontend/src/pages/Clientes.jsx frontend/src/services/clientes.js
git commit -m "feat: cadastro de clientes, saldo devedor e extrato de cobrança (RF02, RF04, RF05)"

git add backend/src/routes/vendas.js backend/src/routes/pagamentos.js frontend/src/pages/Vendas.jsx frontend/src/services/vendas.js
git commit -m "feat: registro de vendas com múltiplos itens e pagamentos (RF03, RF04)"

git add frontend/src/pages/Painel.jsx frontend/src/App.jsx frontend/src/components/AlertaEstoque.jsx backend/src/index.js
git commit -m "feat: integrar navegação do painel e alerta de estoque dedicado"

git push origin <sua-branch>
```

Assim, cada commit corresponde a um grupo de issues específico, e fica fácil de revisar/rastrear depois — mesmo tendo feito tudo numa sentada só.

## Um ponto de atenção antes de considerar pronto

O endpoint de registro de venda **recalcula o preço no servidor** (não confia no valor enviado pelo front-end) e também **valida estoque disponível** antes de vender — isso é importante pra integridade dos dados, mas signfica que, se você tentar vender mais do que tem em estoque, vai receber um erro. Isso é o comportamento esperado, não um bug.
