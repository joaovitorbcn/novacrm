# NovaCRM

Sistema de CRM com login e um painel (dashboard) em português do Brasil:

- **Visão geral** — indicadores, funil e gráficos de receita;
- **Clientes** — cadastro completo (criar, editar, excluir, buscar);
- **Negócios** — quadro kanban arrastável (Lead → Contato → Proposta → Negociação → Ganho/Perdido).

O acesso é só para quem tem usuário no Supabase Auth. Cada registro pertence a um dono (`owner_id`) e o banco aplica RLS (segurança por linha).

## Tecnologias

Next.js (App Router) + TypeScript, Tailwind + shadcn/ui, Supabase (Auth + Postgres), Recharts, @dnd-kit, Vitest, Docker e Easypanel para publicar.

## Variáveis de ambiente

São só duas (veja `.env.example`):

| Variável | O que é |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto, ex.: `https://<seu-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto (`sb_publishable_…` ou a chave *anon* antiga, que começa com `eyJ…`) |

Ambas ficam em Supabase → *Project Settings → API* (ou *API Keys*). **Nunca** use a chave `service_role` no app.

## Rodar localmente

1. Copie `.env.example` para `.env.local` e preencha as duas variáveis (esse arquivo nunca vai para o Git).
2. Instale e rode:

   ```powershell
   npm install
   npm run dev      # http://localhost:3000
   npm test         # testes (Vitest)
   ```

## Configurar o Supabase (passo a passo)

### 1. Criar o usuário e desligar o cadastro

No painel do Supabase:

1. *Authentication → Users → Add user → Create new user*: informe e-mail e senha e marque **Auto Confirm User**.
2. *Authentication → Sign In / Providers*: desligue **Allow new users to sign up**. Assim ninguém além de você consegue criar conta.

### 2. Aplicar a migração (cria as tabelas e a RLS)

O arquivo está em `supabase/migrations/`. Há dois caminhos.

**Caminho A — Supabase CLI (recomendado)**. Rode em um terminal normal (PowerShell), na pasta do projeto:

```powershell
npx supabase login
npx supabase link --project-ref <seu-ref>
npx supabase db push --remote
```

Atenções:

- `npx supabase login` **não funciona** dentro de terminais não interativos (como o executor de comandos de uma ferramenta de IA). Rode no PowerShell. Nunca cole o *access token* em chats ou arquivos.
- O `link` pede a **senha do banco** (definida ao criar o projeto; dá para redefinir em *Project Settings → Database*).
- Sem `--remote`, o `db push` tenta o banco **local** (Docker, `127.0.0.1:54322`) e falha com "failed to connect to postgres". Use sempre `--remote` para a nuvem.

**Caminho B — sem CLI**: abra *SQL Editor* no Supabase, cole o conteúdo do arquivo de `supabase/migrations/` e clique em **Run**. Observação: nesse caso a CLI não saberá que a migração foi aplicada.

### 3. Gerar e rodar os dados de exemplo (seed)

```powershell
npm run seed:gerar -- <seu e-mail>
```

Isso escreve `supabase/seed.local.sql` (ignorado pelo Git, pois contém seu e-mail). Abra o arquivo, copie o conteúdo, cole no *SQL Editor* do Supabase e clique em **Run**. O e-mail precisa ser o do usuário criado no passo 1.

### 4. Conferir a RLS

```powershell
node scripts/verificar-rls.mjs
```

Deve mostrar que, sem login, a chave pública lê **0 linhas**.

## Publicar no Easypanel (Docker)

O `Dockerfile` usa `node:26-slim`, gera a versão *standalone* do Next.js e roda como usuário sem privilégios na porta `3000`.

> **Ponto crítico: build args.** As variáveis `NEXT_PUBLIC_*` são embutidas no código **na hora do build**, não na execução. Por isso precisam chegar ao `docker build`. Se não chegarem, o build para com a mensagem `ERRO: faltam NEXT_PUBLIC_SUPABASE_URL/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY como build args`.

### 1. Subir o código para o GitHub

1. Antes, confira com `git ls-files` que não há `.env.local`, `supabase/seed.local.sql` nem seu e-mail no repositório.
2. Crie um repositório **público** no GitHub (nada secreto está commitado) e envie:

   ```powershell
   git remote add origin https://github.com/<seu-usuario>/<seu-repo>.git
   git push -u origin main
   ```

### 2. Criar o serviço no Easypanel

1. *Create Service → App*.
2. *Source*: GitHub (ou Git com a URL pública do repositório, sem token), branch `main`.
3. *Build*: escolha **Dockerfile**.
4. Em **Environment**, defina as duas variáveis (`NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).
5. Se o serviço tiver um campo **Build Args** (ou opção de variável "em tempo de build"), preencha as **mesmas duas** variáveis ali também. Algumas versões do Easypanel repassam o Environment ao build automaticamente; outras exigem o campo de build args. Preencher nos dois lugares cobre os dois casos.
6. Em **Domains**, aponte o seu domínio para a porta **3000**.
7. Clique em **Deploy** e acompanhe o log. Se aparecer o erro do `test -n`, as variáveis não chegaram ao build: revise o passo 5.

### 3. Configurar a URL no Supabase

*Authentication → URL Configuration → Site URL* = `https://<seu-dominio>`. É recomendado, mas não essencial (o app não usa fluxos por e-mail).

### 4. Atualizar depois (redeploy)

- **Manual**: botão **Deploy** no serviço do Easypanel.
- **Automático**: copie o *Deploy Webhook* do Easypanel e cadastre em GitHub → *Settings → Webhooks* (evento `push`).

Se mudar as variáveis `NEXT_PUBLIC_*`, faça um novo build (um restart não basta).

### 5. Conferir em produção

Abra `https://<seu-dominio>`: deve redirecionar para `/login`. Entre, navegue pelas três páginas, mova um negócio, recarregue e confirme que a mudança ficou. Rode `node scripts/verificar-rls.mjs` de novo.

## Supabase gratuito pausa por inatividade

No plano gratuito, o projeto é **pausado após cerca de 1 semana sem uso**, e o login deixa de funcionar. Para reativar: Dashboard do Supabase → seu projeto → **Restore** e aguarde alguns minutos.

## Segurança

- O repositório é público: nunca commite `.env.local`, chaves, senhas nem `supabase/seed.local.sql`.
- Só a chave pública (publishable/anon) vai para o app; a `service_role` nunca.
- A senha do usuário é digitada só no navegador.
