# Sprint 6

## Período

23/10/2026 a 05/11/2026

## Objetivo

Implementar o núcleo financeiro do SGCC: cadastro de clientes (RF02), registro de vendas com múltiplos itens (RF03), cálculo de saldo devedor e registro de pagamentos (RF04), e geração de extrato de cobrança (RF05).

## Milestone

Sprint 6 (GitHub)

## Itens planejados

- [x] PBI — Cadastrar cliente com nome e telefone (RF02)
- [x] PBI — Registro de vendas, com suporte a múltiplos produtos por venda (RF03)
- [x] PBI — Cálculo de saldo devedor por cliente e registro de pagamentos (RF04)
- [x] PBI — Geração de extrato de cobrança em texto, pronto para WhatsApp (RF05)
- [ ] Testar isolamento de dados entre comerciantes diferentes (RF02)
- [ ] Testar cálculo de saldo com múltiplas vendas e pagamentos parciais (RF04)
- [ ] Testar se o extrato gerado bate com o saldo devedor real (RF05)

## Responsáveis

| Pessoa | Frente |
|---|---|
| Luis Britto | Front-end (clientes) e integração |
| João Lucas | Front-end (vendas) |
| Cauã Medeiros | Back-end (clientes, vendas, pagamentos) |
| Fernanda Moraes | Testes e validação |

## Entregas

- Cadastro e listagem de clientes, com saldo devedor calculado automaticamente na própria listagem.
- Registro de vendas com carrinho de múltiplos produtos, calculando o valor total no servidor (não confiando em valores vindos do front-end) e validando estoque disponível antes de confirmar a venda.
- Baixa automática de estoque ao registrar uma venda.
- Diferenciação entre venda "à vista" (quitada automaticamente) e "fiada" (gera saldo devedor).
- Registro de pagamentos, com quitação automática da venda quando o valor pago cobre o total.
- Geração de extrato de cobrança em texto, copiável diretamente para a área de transferência (pronto para colar no WhatsApp).

## Issues concluídas

- #33 — Cadastro de clientes (RF02)
- Features de RF03 (Registro de vendas), RF04 (Cálculo de saldo devedor) e RF05 (Extrato de cobrança) e suas Tasks correspondentes

## Pull requests aceitos

- `feature/sprint5-6-vendas-clientes` → `main` — (https://github.com/CAMPUSCEUB/SIstemadeGestaoComercial/pull/58#issue-5591181687)

## Evidências

<img width="1048" height="576" alt="image" src="https://github.com/user-attachments/assets/3628e979-98a1-4275-b81b-a27fc5e58d07" />
<img width="935" height="511" alt="image" src="https://github.com/user-attachments/assets/a509137f-d5e5-41de-8388-7cc2ff3d4bcf" />
<img width="687" height="415" alt="image" src="https://github.com/user-attachments/assets/5de38ab8-1143-4bcc-86aa-143bbf53e38b" />





## Impedimentos

- Ao usar `navigator.clipboard` (para copiar o extrato), a funcionalidade depende de o site rodar em HTTPS ou `localhost` — funciona em desenvolvimento, mas precisa ser confirmada após o deploy em produção.
- Nenhum outro impedimento registrado até o momento; sprint concluída dentro do prazo planejado.

## Retrospectiva

*(preencher ao final da sprint, após os testes formais de RF02, RF04 e RF05 serem concluídos pela Fernanda)*

## Próximas ações

- Concluir os testes pendentes de isolamento de dados, cálculo de saldo e geração de extrato.
- Avançar para a Sprint 7: catálogo digital público (RF06) e botão de compra via WhatsApp (RF07).
- Confirmar o funcionamento do `navigator.clipboard` após o deploy em produção.
