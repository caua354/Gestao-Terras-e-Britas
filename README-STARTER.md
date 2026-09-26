# Como usar este starter

Este pacote cobre as 4 Tasks de infraestrutura do Épico 0 e o back-end/front-end do RF08 (Login).

## 1. Onde colocar

Extraia as pastas `backend/` e `frontend/` na raiz do repositório clonado localmente (ao lado de `docs/`, `entregas/`, `sprints/` etc.), e copie também o `.gitignore` para a raiz (ou mescle com o que já existir).

## 2. Back-end

```bash
cd backend
cp .env.example .env      # depois edite o .env com a URL real do banco (Render/Railway) e um JWT_SECRET
npm install
npm run migrate           # cria as tabelas no banco (rode uma vez só)
npm run dev                # inicia o servidor em http://localhost:3001
```

Teste rapidamente: `curl http://localhost:3001/health` deve responder `{"status":"ok",...}`.

Crie um usuário de teste para conseguir logar:
```bash
curl -X POST http://localhost:3001/cadastro \
  -H "Content-Type: application/json" \
  -d '{"nome":"Comerciante Teste","email":"teste@sgcc.com","senha":"123456"}'
```

## 3. Front-end

Em outro terminal:
```bash
cd frontend
cp .env.example .env      # ajuste VITE_API_URL se o back-end estiver em outra porta/URL
npm install
npm run dev                # abre em http://localhost:5173
```

Acesse `http://localhost:5173/login` e entre com o e-mail/senha cadastrados acima.

## 4. O que já está pronto (Tasks cobertas)

- ✅ Criar e configurar o projeto React (front-end) — estrutura básica com rotas
- ✅ Criar e configurar o projeto Node.js/Express (back-end) — servidor + endpoint `/health`
- ✅ Criar banco de dados PostgreSQL e rodar as migrações iniciais — `migrations/001_init.sql`
- ✅ Criar tela de login (front-end) — `frontend/src/pages/Login.jsx`
- ✅ Implementar endpoint de autenticação no back-end — `backend/src/routes/auth.js`
- ✅ Implementar hash de senha no cadastro/login — usa `bcrypt`
- ✅ Criar middleware de proteção de rotas do painel interno — `backend/src/middleware/autenticar.js`

## 5. O que falta (fazer em seguida, cada um na sua Task)

- Deploy do back-end no Render/Railway e do front-end na Vercel (Task de integração — configurar `CORS_ORIGIN` e `VITE_API_URL` com as URLs reais)
- Testar o fluxo de login (Task da Fernanda): tentar login certo, senha errada, e acessar `/painel` sem estar logado
- A partir daqui, as próximas Tasks (RF01 — cadastro de produtos, RF02 — cadastro de clientes) seguem o mesmo padrão: uma rota em `backend/src/routes/`, uma tela em `frontend/src/pages/`

## 6. Fluxo de commit (lembrando o combinado)

Cada Task = uma branch = um PR:
```bash
git checkout -b feature/<numero-da-issue>-descricao-curta
git add .
git commit -m "feat: criar projeto Node.js/Express (RF08)"
git push origin feature/<numero-da-issue>-descricao-curta
```
Depois abra o PR no GitHub normalmente, com `Closes #<número>`.
