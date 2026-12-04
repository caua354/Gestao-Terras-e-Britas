# Aplicação das 10 heurísticas de Nielsen no SGCC (Terras e Britas)

Documento de apoio à avaliação de usabilidade. Cada heurística aparece com o que foi implementado e onde.

| # | Heurística | O que foi feito | Onde |
|---|-----------|-----------------|------|
| 1 | Visibilidade do status do sistema | Item do menu ativo destacado; indicador "Carregando…" em toda busca; mensagens de sucesso/erro com ícone; botões mudam para "Salvando…"; pilhas de estoque e números animados mostram a situação em tempo real; selos "Em dia / Estoque baixo / Acabou". | Layout, Carregando, Mensagem, Estoque |
| 2 | Correspondência com o mundo real | Linguagem da obra: "pilha", "viagem de caminhão", "m³", "A prazo" (no lugar de "fiado"), "Receber", "Cobrar", "Registrar entrada". Cores das pilhas seguem o material (areia vermelha avermelhada, brita cinza). | Estoque, Vendas, Clientes, formatar.js |
| 3 | Controle e liberdade do usuário | Botão Cancelar em todo formulário; "Limpar" na venda; cancelar venda (devolve estoque); desativar item em vez de excluir (reversível); janelas de confirmação. | Produtos, Vendas, BotaoCancelarVenda, Confirmar |
| 4 | Consistência e padrões | Componentes únicos (Campo, CabecalhoPagina, Mensagem, Confirmar, EstadoVazio); mesmos tokens de cor, espaçamento e tamanho de campo (52 px) em todas as telas; ícone + rótulo sempre juntos. | components/, index.css |
| 5 | Prevenção de erros | Máscaras de telefone e CPF/CNPJ; unidade filtrada por tipo; quantidade inteira bloqueada para viagem/diária; aviso de estoque insuficiente antes de enviar; vencimento sem data passada; item "sob consulta" não vende; confirmação antes de excluir/cancelar; seletor visual de tipo e de pagamento. | Produtos, Clientes, Vendas |
| 6 | Reconhecimento em vez de memorização | Ícones universais (WhatsApp verde, pessoa para clientes, caminhão, máquina, pilha); listas de seleção em vez de digitação; atalhos de período e de vencimento; valores sugeridos (saldo restante no pagamento). | Icone, Painel, Relatórios, Vendas |
| 7 | Flexibilidade e eficiência | Ações rápidas no Painel; busca em Clientes, Itens e Estoque; filtros no Histórico; "Pagar tudo o que falta"; "Registrar entrada" direto no cartão de estoque; link do catálogo copiável. | Painel, Estoque, Clientes |
| 8 | Design estético e minimalista | Formulários recolhidos até clicar em "Novo"; cada tela mostra só o necessário; textos curtos; hierarquia por tamanho (fonte base 18 px). | Produtos, Clientes |
| 9 | Ajudar a reconhecer, diagnosticar e corrigir erros | Mensagem de erro diz o problema e como resolver ("Em viagens, use número inteiro", "Só tem 8 m³ em estoque"); campo com erro fica destacado e com texto abaixo; exclusão bloqueada sugere "Desativar". | Campo, Vendas, Produtos |
| 10 | Ajuda e documentação | Página Ajuda com 8 tópicos e botão de WhatsApp; dicas sob os campos; estados vazios explicam o próximo passo. | Ajuda, EstadoVazio |

## Outros pontos pedidos na avaliação

- **Alinhamento uniforme:** todos os campos usam o mesmo componente e a mesma grade; cabeçalho de página padronizado; menu lateral fixo.
- **Fonte maior:** base de 18 px, campos e botões com altura mínima de 44–52 px.
- **Estoque visual:** tela Estoque com pilha animada por material, quantidade em destaque, marca do mínimo e capacidade do pátio.
- **Relatório de vendas:** por dia, semana e mês, por material, em reais ou em quantidade.
- **Sistema específico:** itens de três tipos (material, serviço, locação), com unidades de obra (m³, viagem, hora, diária).


## Atualização — novas telas (Vender combinado, Faturamento, Propostas, Painel)

- **Reconhecimento em vez de memorização:** o Relatório e o gráfico do Painel usam botões visíveis (Dia / Semana / Mês e períodos) no lugar de listas suspensas; o tipo de gasto aparece como botões com ícone.
- **Correspondência com o mundo real:** pagamento descrito como "Tudo agora", "Uma parte agora e o resto em parcelas" e "Paga depois"; material de obra descrito como "Material retirado de uma obra".
- **Visibilidade do estado do sistema:** o resumo de entrada + parcelas (valores e datas) aparece antes de registrar a venda; o Painel mostra Entrou × Saiu do mês.
- **Prevenção de erros:** entrada não pode ser maior ou igual ao total; confirmação antes de apagar gasto ou proposta.
- **Controle do usuário:** proposta pode ser editada, reenviada pelo WhatsApp, impressa ou salva em PDF.

## Atualização — modelo de proposta e cadastros

- **Reconhecimento em vez de memorização:** gastos podem ser anotados escolhendo equipamento, funcionário ou material já cadastrados, sem digitar; a descrição é preenchida sozinha.
- **Consistência e padrões:** a proposta é preenchida em um modelo que tem o mesmo formato do documento impresso e assinado (objeto, itens, condições, aceite).
- **Flexibilidade e eficiência:** observações são opcionais em gastos e cadastros; o painel abre direto nas vendas do mês e não repete números já mostrados no gráfico.

## Atualização — nomes das áreas, textos de apoio e proposta em PDF

- **Correspondência entre o sistema e o mundo real:** “Materiais e serviços” virou **Catálogo de vendas** (o que gera receita) e “Cadastros” virou **Frota e recursos** (máquinas, veículos, funcionários e materiais internos), separando o que se vende do que se gerencia.
- **Ajuda e documentação no ponto de uso:** textos curtos no topo de Frota e recursos e na locação do Catálogo de vendas explicam para que serve cada tela.
- **Prevenção de erros e eficiência:** em Faturamento → Anotar gastos, o atalho “+ Cadastrar novo equipamento na Frota” leva direto à tela certa quando a máquina ainda não existe.
- **Controle e liberdade do usuário:** “Compartilhar PDF” envia o arquivo sem mensagem automática; o usuário escreve o que quiser. O bloco “Aceite” foi removido porque a assinatura (gov.br ou papel) já é feita no bloco de assinaturas.
