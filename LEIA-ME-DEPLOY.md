# SGCC — Pacote do site completo (back-end + front-end)

Este pacote contém **o código inteiro e atualizado** do sistema, com todos os requisitos funcionais (RF01 a RF10):
login e **cadastro de comerciante**, produtos (cadastrar, editar, excluir, alerta de estoque baixo), clientes, vendas com
vários produtos, saldo devedor, pagamentos, extrato de cobrança (copiar ou enviar pelo WhatsApp), **histórico com filtros (RF10)**,
catálogo público e compra via WhatsApp. O visual segue a identidade da empresa cliente **Terras e Britas Terraplanagem** (grafite, amarelo de máquina, faixa de segurança), com materiais vendidos por unidade de medida (m³, tonelada, viagem, hora).

## 1. Como colocar no repositório

1. Na pasta do repositório clonado, **crie uma branch nova** a partir da `main` atualizada:
   ```bash
   git checkout main
   git pull
   git checkout -b feature/entrega-final-site
   ```
2. Extraia este zip **dentro da pasta do repositório**, de modo que as pastas `backend/` e `frontend/` se misturem com as existentes.
   Quando perguntar, **substitua todos os arquivos**.
3. Rode `npm install` dentro de `backend/` e dentro de `frontend/`. Na sua máquina, que já rodava o projeto, as dependências já estão instaladas e nada muda; em um computador novo, esse passo é obrigatório.
4. Seu arquivo `.env` (dos dois lados) **não é tocado** — continue usando o que já funciona na sua máquina. Em um computador novo, veja a seção 1.1.

## 1.1 Rodando em outro computador (colegas de equipe)

**Pré-requisitos:** Git e Node.js 18 ou superior instalados.

O caminho certo é pelo repositório, não por zip: depois que este código for commitado e mesclado na `main`,
cada colega faz `git clone` (ou `git pull`, se já tem o clone). Passar o zip de mão em mão gera versões diferentes do código.

Passo a passo no computador novo:

1. Clonar o repositório e entrar na pasta.
2. Criar os arquivos de configuração a partir dos modelos:
   - `backend/.env.example` → copiar para `backend/.env` e preencher `DATABASE_URL` e `JWT_SECRET`
   - `frontend/.env.example` → copiar para `frontend/.env` (o valor padrão `http://localhost:3001` já serve)
3. Instalar as dependências: `npm install` em `backend/` e em `frontend/`.
4. Subir os dois lados: `npm run dev` em cada pasta.
5. Abrir `http://localhost:5173`.

**Sobre o banco de dados**, há duas opções:

- **Todos usam o mesmo banco (Neon do projeto):** quem criou o banco passa a `DATABASE_URL` por mensagem privada.
  Ela contém a senha: nunca vai no repositório, no zip nem em grupo aberto. Todos veem os mesmos dados.
- **Cada um cria o próprio banco:** criar um projeto gratuito em https://neon.tech, copiar a connection string e,
  no **SQL Editor** do Neon, colar e executar o conteúdo de `backend/migrations/001_init.sql`.
  (O comando `npm run migrate` exige o programa `psql` instalado, que a maioria das máquinas não tem.)

## 1.2 Qual banco o sistema usa e como trocar

O sistema usa **PostgreSQL** (decisão registrada no ADR-0001), hoje hospedado no Neon. O endereço do banco não está
escrito no código: vem da variável `DATABASE_URL` do arquivo `.env` (e do painel do Render, em produção).

- **Trocar o servidor, mantendo PostgreSQL** (Neon, Supabase, Render, Railway, PostgreSQL instalado na máquina):
  é só trocar a `DATABASE_URL` e executar o `001_init.sql` no banco novo. Qualquer integrante consegue fazer isso.
  Para PostgreSQL local, use `localhost` na URL (ex.: `postgresql://usuario:senha@localhost:5432/sgcc`), porque o código
  desliga o SSL apenas nesse caso.
- **Trocar o tipo de banco** (MySQL, MongoDB, SQLite): não é só configuração. As consultas SQL de todas as rotas usam
  recursos do PostgreSQL e teriam de ser reescritas, além de exigir um novo ADR e a atualização de `docs/arquitetura.md`.
  Não é recomendado perto da entrega.

## 1.3 Identidade da empresa (Terras e Britas)

- **Logo:** salve o arquivo da logo como `frontend/public/logo.png` (fundo transparente funciona melhor) e faça commit.
  Sem o arquivo, o site mostra "Terras e Britas" em texto.
- **Dados da empresa** (telefone, endereço, Instagram, textos dos serviços): edite só `frontend/src/empresa.js`.
- **Unidade de medida:** cada material tem uma unidade (un, m³, t, viagem, hora). A coluna `unidade` é criada
  **automaticamente** quando o back-end inicia (equivale a `backend/migrations/002_unidade_medida.sql`), então não precisa
  rodar nada à mão. Materiais antigos ficam como "un" e podem ser editados.
- **Cadastre materiais reais** (ex.: Brita 1, Areia lavada, Aterro por m³ ou viagem) com descrição e foto, para o catálogo
  ficar com a cara da empresa.
- Os pedidos do catálogo vão para o WhatsApp cadastrado pelo comerciante; se ele não tiver telefone, usa o da empresa.

## 2. Testar localmente (faça isso antes de publicar)

```bash
# terminal 1
cd backend && npm run dev
# terminal 2
cd frontend && npm run dev
```

Roteiro rápido (5 minutos):

1. Abra `http://localhost:5173` → **Criar conta** (teste a tela de cadastro) ou entre com um usuário existente.
2. **Produtos**: cadastre 2 produtos (um deles com estoque igual ao mínimo, para ver o alerta no Painel). Edite um e exclua outro.
3. **Clientes**: cadastre um cliente.
4. **Vendas**: registre uma venda **fiada** com 2 produtos. Confira que o estoque diminuiu.
5. **Clientes**: o saldo devedor aparece. Clique em **Gerar extrato** (copiar / enviar pelo WhatsApp) e em **Registrar pagamento**.
6. **Histórico**: filtre por cliente e por período.
7. **Painel**: copie o link do catálogo, abra em aba anônima, escolha produtos e clique em **Enviar pedido pelo WhatsApp**.

> Importante: usuários criados antes desta versão podem não ter telefone salvo. Sem telefone, o catálogo não consegue
> abrir o WhatsApp (ele mostra um aviso). Crie um usuário novo pela tela de cadastro, ou ajuste no banco:
> `UPDATE usuarios SET telefone = '61999999999' WHERE email = 'seu@email.com';`

## 3. Publicar (deixar o site funcionando na internet)

O banco (Neon) **já está pronto** e já tem as tabelas. Só falta publicar o back-end e o front-end.

### 3.1 Back-end no Render

1. Em https://render.com, entre com o GitHub e clique em **New + → Web Service**.
2. Escolha o repositório do SGCC (a branch que contém este código — pode ser a `main`, depois do merge).
3. Preencha:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
4. Em **Environment Variables**, adicione:
   - `DATABASE_URL` → a mesma do seu `.env` local (Neon)
   - `JWT_SECRET` → uma frase longa e secreta (pode ser a do seu `.env`)
   - `CORS_ORIGIN` → por enquanto `http://localhost:5173` (você troca no passo 3.3)
5. **Create Web Service** e aguarde o deploy. Copie a URL gerada (algo como `https://sgcc-backend.onrender.com`).
6. Abra `SUA-URL/health` no navegador: deve responder `{"status":"ok",...}`.

### 3.2 Front-end na Vercel

1. Em https://vercel.com, entre com o GitHub → **Add New → Project** → escolha o repositório.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (detecta sozinho)
3. Em **Environment Variables**, adicione:
   - `VITE_API_URL` → a URL do back-end do passo 3.1, **sem barra no final** (ex.: `https://sgcc-backend.onrender.com`)
4. **Deploy**. Copie a URL do site (ex.: `https://sgcc.vercel.app`).

> O arquivo `frontend/vercel.json` (já incluído) faz o link do catálogo funcionar quando aberto direto ou atualizado.
> Sem ele, a Vercel responde 404 em `/catalogo/1`.

### 3.3 Liberar o front-end no back-end (CORS)

1. No Render, abra o serviço do back-end → **Environment**.
2. Troque `CORS_ORIGIN` pela URL **exata** do site na Vercel, sem barra no final (ex.: `https://sgcc.vercel.app`).
   Para aceitar também o ambiente local, separe por vírgula: `https://sgcc.vercel.app,http://localhost:5173`.
3. Salve (o Render reinicia sozinho).

### 3.4 Teste em produção

Repita o roteiro da seção 2, agora pela URL da Vercel. Se tudo passar, o sistema está entregue.

## 4. Antes de apresentar ao professor

- **O Render grátis "dorme"** após alguns minutos sem uso: a primeira chamada pode levar de 30 a 60 segundos.
  Poucos minutos antes da apresentação, abra `SUA-URL-DO-RENDER/health` e faça um login para "acordar" o servidor.
- Deixe pelo menos 3 produtos, 2 clientes e algumas vendas (à vista e fiada) cadastrados, para a demonstração.
- Tenha o link do catálogo à mão (Painel → Copiar link).

## 5. Problemas comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| "Não foi possível conectar ao servidor" | `VITE_API_URL` errada, ou back-end dormindo | Conferir a variável na Vercel (e refazer o deploy); abrir `/health` do Render |
| Erro de CORS no console / telas vazias | `CORS_ORIGIN` diferente da URL real da Vercel | Ajustar no Render (sem barra no final) |
| Mudei `VITE_API_URL` e nada mudou | Variáveis do Vite só entram no build | Na Vercel: Deployments → Redeploy |
| 404 ao abrir `/catalogo/1` direto | Falta o `vercel.json` | Confirmar que `frontend/vercel.json` está no repositório |
| Render falha ao iniciar com "Variável de ambiente obrigatória não definida" | Falta `DATABASE_URL` ou `JWT_SECRET` | Adicionar no painel do Render |
| WhatsApp abre sem número | Comerciante sem telefone cadastrado | Ver nota da seção 2 |

## 6. Depois de publicar (documentação)

- Coloque as URLs de produção no `README.md` do repositório (seção "Como executar → Implantação").
- Registre no relatório da sprint o que foi entregue (RF10, deploy, ajuste visual) e feche a Task de deploy (#38).
- Commit sugerido:
  ```bash
  git add backend frontend
  git commit -m "feat: entrega final do site (histórico RF10, cadastro, visual, ajustes e deploy)"
  git push origin feature/entrega-final-site
  ```
  Depois abra o Pull Request para a `main`.

---

## Atualização: ajustes pedidos pela professora

O que mudou: menu lateral com ícones, fonte maior, tela **Estoque** (pilhas animadas), tela **Relatórios** (dia, semana e mês por material), itens de três tipos (material, serviço e locação de máquina) com unidades de obra, entrega e vencimento na venda, forma de pagamento no recebimento, cancelamento de venda e edição de cliente. As heurísticas de Nielsen estão em `docs/heuristicas-nielsen.md`.

Como aplicar:
1. Extraia o zip por cima da pasta do projeto (não apague os arquivos `.env`).
2. Reinicie o back-end e o front-end. As novas colunas do banco são criadas sozinhas na inicialização (migração idempotente em `backend/src/db/migrar.js`); os scripts equivalentes estão em `backend/migrations/002_*.sql` e `003_*.sql`.
3. Cadastre os itens em **Catálogo de vendas** (escolha o tipo e a unidade) e teste Estoque e Relatórios.

### Ajuste de catálogo da empresa
- A unidade "saco" foi removida e o cimento não faz mais parte dos exemplos: a Terras e Britas não vende esses itens. Itens antigos em "saco" passam sozinhos para "un" na próxima inicialização.
- Caminhão pipa pode ser cadastrado como **Serviço** ou **Locação de máquina**, cobrado por viagem, hora ou diária (a escolha da unidade é do cadastro).


## Atualização de 27/11/2026: nova dependência no front-end

A proposta agora gera o PDF no navegador com a biblioteca `pdf-lib`. Depois de baixar esta versão:

1. Na sua máquina, rode `npm install` dentro de `frontend/` (instala o `pdf-lib`).
2. Se o repositório tiver `frontend/package-lock.json`, faça commit dele junto com o `package.json`.
3. No Render, o Build Command do site estático precisa instalar as dependências (`npm install && npm run build`). Se já estiver assim, não muda nada.


## Atualização de 05/12/2026: relatório de gestão, PDF da proposta e Render

- **Relatório de gestão** (Painel e Faturamento): escolha o período (hoje, 7 dias, 30 dias, 3 meses, 6 meses, 1 ano ou todo o período) e baixe a **planilha (Excel)** ou o **relatório (PDF)**. A planilha tem resumo com fórmulas, evolução, faturamento por item, gastos por tipo/equipamento/funcionário/material, fluxo de caixa, contas a receber, ranking de clientes e todos os lançamentos do período. Com "Todo o período", ela serve como cópia de segurança. Não precisa instalar nada novo.
- **Proposta:** o botão **Imprimir** agora imprime o mesmo PDF do botão **Baixar PDF** (logo sem linha cortando e assinaturas lado a lado nos dois).
- **Ajuste no banco (`backend/src/db/index.js`):** a conexão ignora o `sslmode` da URL e sempre usa SSL. Neon e Render continuam funcionando.
- **Ajuste no servidor (`backend/src/index.js`):** aceita o prefixo `/api`, caso site e API fiquem no mesmo endereço.
- **Render:** back-end como *Web Service* (Root Directory `backend`, `npm install`, `npm start`, health check `/health`) e site como *Static Site* (Root Directory `frontend`, `npm install && npm run build`, pasta `dist`, regra de Rewrite `/*` → `/index.html`). Variáveis: `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (URL do site) no back-end e `VITE_API_URL` (URL do back-end) no site.
