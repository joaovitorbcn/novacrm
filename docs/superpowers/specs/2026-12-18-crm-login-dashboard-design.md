# NovaCRM: login + dashboard de CRM — design

Data: 2026-12-18
Status: aprovado pelo usuário em conversa (aguardando revisão do documento)

## 1. Intenção e porquê

Projeto de prática pessoal, feito a partir de uma aula assistida. O objetivo é ter
um sistema **moderno e "tecnológico"** de verdade, **publicado na internet**, com:

- uma tela de login (e-mail + senha);
- um dashboard de CRM acessível só depois do login.

Só o próprio usuário fará login. Os dados de clientes são **inventados**. O usuário
não teve aulas de stacks específicas e delegou todas as escolhas técnicas e de
conteúdo ao construtor; o que se espera é um resultado com cara de produto real,
usando ferramentas que o mercado usa hoje.

**Sucesso** = o usuário abre um link público, entra com seu e-mail e senha, vê um
painel bonito com números, gráfico e funil calculados a partir de um banco real,
e consegue cadastrar/editar clientes e mover negócios entre etapas, com tudo
salvo.

## 2. Objetivos, não-objetivos, anti-objetivos

**Objetivos**
- Login com e-mail/senha funcionando; rotas do dashboard protegidas.
- Três páginas: Visão geral, Clientes (CRUD), Negócios (quadro kanban arrastável).
- Dados persistidos num banco Postgres real (Supabase), com seed de dados fictícios.
- Site publicado no **Easypanel** (servidor do usuário) como container Docker, construído a
  partir do repositório GitHub com o `Dockerfile` do projeto.
- Visual escuro "tech" por padrão, com alternância para tema claro.

**Não-objetivos (fora do escopo desta versão)**
- Tela de cadastro de usuários (o usuário único é criado direto no painel do Supabase).
- Recuperação/troca de senha, login social, 2FA.
- Múltiplos usuários com papéis/permissões diferentes.
- Envio de e-mails, notificações, integrações externas.
- Aplicativo mobile (o site deve ser utilizável no celular, mas o alvo é desktop).

**Anti-objetivos (seria fracasso mesmo funcionando)**
- Senhas guardadas ou verificadas por código próprio (inseguro): o login é todo do Supabase Auth.
- Dashboard com números "chumbados" no código em vez de calculados do banco.
- Dados acessíveis sem login (ex.: tabelas sem RLS, chave `service_role` exposta no navegador).
- Projeto tão complexo que o usuário não consiga entender e mexer depois: preferir
  soluções padrão e documentadas a abstrações próprias.

## 3. Restrições

- Ambiente do usuário: Windows 11, Node v26, npm 11, Git 2.56. Pasta do projeto:
  `C:\Users\joaov\OneDrive\Área de Trabalho\Teste\aula` (vazia; ainda não é repositório git).
  O caminho contém espaço e acento e fica dentro do OneDrive: comandos devem citar o caminho.
- Hospedagem do site: **Easypanel** do usuário, via container Docker. **Não usar Vercel.**
- Serviços: Supabase em nuvem (plano free, supabase.com) e GitHub. O usuário
  precisará criar essas contas; o construtor deve guiá-lo nos passos manuais.
- Interface toda em **português do Brasil**; moeda em R$ (`pt-BR`, `BRL`); datas em `dd/mm/aaaa`.

## 4. Abordagens consideradas

1. **Next.js + Supabase (Auth + Postgres)** — *escolhida.* Um único projeto
   para telas e lógica; login seguro pronto; banco real. (Inicialmente com Vercel;
   depois o usuário definiu a hospedagem no Easypanel — ver 4.1.)
2. **Next.js com login próprio + SQLite local** — sem serviços externos, mas o login feito
   à mão é mais código sensível. (Na avaliação original, com Vercel, o SQLite também não
   persistiria; no Easypanel persistiria com um volume.)
3. **React (Vite) + API Node/Express + JWT próprio** — didático "por dentro", mas são
   dois projetos para hospedar e mais código de segurança escrito à mão.

O usuário escolheu a opção 1.

### 4.1 Onde fica o Supabase
- **A. Supabase em nuvem (supabase.com, free)** — *escolhida pelo usuário, por recomendação.*
  Sem manutenção de banco, não pesa no servidor do Easypanel. Custo: pausa após ~1 semana
  sem uso.
- **B. Supabase self-hosted no Easypanel (template)** — tudo no próprio servidor, sem pausa,
  mas ~10 serviços, ≥4 GB de RAM recomendados, backups/atualizações por conta do usuário.
  Migração futura de A para B só troca URL e chave nas variáveis de ambiente.

## 5. Decisões tomadas

### 5.1 Stack
- **Next.js** (versão estável atual, App Router) + **TypeScript**.
- **Tailwind CSS** + **shadcn/ui** (componentes) + **lucide-react** (ícones).
- **next-themes** para tema escuro/claro (padrão: escuro).
- **Supabase**: Auth (e-mail/senha) e Postgres; cliente via `@supabase/ssr`
  (cookies, compatível com Server Components e com o arquivo de interceptação de rotas:
  `proxy.ts` no Next ≥16, `middleware.ts` em versões anteriores).
- **Chave pública do Supabase:** projetos novos fornecem a chave *publishable*
  (`sb_publishable_…`); projetos antigos, a *anon* (JWT `eyJ…`). O app aceita qualquer uma das
  duas na mesma variável `NEXT_PUBLIC_SUPABASE_ANON_KEY` (confirmar no guia atual do Supabase
  se o nome recomendado mudou e, se mudou, adotar o nome oficial em todo o projeto).
- **Recharts** (via componentes de gráfico do shadcn/ui) para gráficos.
- **dnd-kit** para arrastar cartões no kanban.
- **GitHub** + **Docker** + **Easypanel** para publicação.

### 5.2 Fluxo de login
- `/login`: logo "NovaCRM", campos e-mail e senha, botão "Entrar".
  Credenciais erradas → mensagem de erro em português abaixo do formulário;
  botão mostra estado de carregamento.
- Sucesso → redireciona para `/dashboard`.
- Qualquer rota `/dashboard/*` sem sessão → redireciona para `/login`.
  Acessar `/login` já logado → redireciona para `/dashboard`. `/` redireciona conforme a sessão.
- "Sair" no menu encerra a sessão e volta para `/login`.
- A renovação da sessão acontece no proxy/middleware (padrão oficial do `@supabase/ssr`).
  **Todo redirecionamento feito ali precisa copiar os cookies** da resposta do Supabase para a
  resposta de redirecionamento; sem isso o token renovado se perde (logouts aleatórios ou
  loops de redirecionamento). O usuário é validado com `getClaims()`/`getUser()`, não só `getSession()`.
- Sem cadastro público: o usuário é criado no painel do Supabase (Authentication → Users)
  e o cadastro público de contas fica **desativado** no Supabase.

### 5.3 Layout do dashboard
- Menu lateral: logo, **Visão geral**, **Clientes**, **Negócios**, alternância de tema, **Sair**.
  No celular, o menu vira gaveta (botão hambúrguer).
- Topo de cada página: título da página e e-mail do usuário logado.
- Visual: fundo azul-escuro (~`#0b1020`), cartões um tom acima (~`#121a33`),
  destaque ciano (~`#22d3ee`); status em verde/âmbar/cinza; ganho verde, perdido vermelho.
  Tema claro equivalente com fundo claro e mesmo destaque.
- Esboços de referência: `.superpowers/brainstorm/*/content/recomendacao-v2.html`.

### 5.4 Página "Visão geral" (`/dashboard`)
Quatro cartões de indicadores:
| Indicador | Cálculo |
|---|---|
| Clientes ativos | contagem de clientes com status `ativo`; subtítulo "+N no mês" = clientes criados no mês corrente, **de qualquer status** |
| Negócios em aberto | contagem de negócios em etapas `lead`, `contato`, `proposta`, `negociacao`; subtítulo = soma dos valores |
| Receita do mês | soma de `valor` de negócios `ganho` com `fechado_em` no mês corrente; subtítulo = variação % vs. mês anterior |
| Taxa de conversão | ganhos ÷ (ganhos + perdidos), considerando negócios fechados nos últimos 90 dias |

Mais:
- **Gráfico de barras** "Receita ganha — últimos 12 meses" (soma de `valor` de ganhos por mês de `fechado_em`).
- **Funil de vendas**: quantidade de negócios por etapa aberta + ganhos (barras horizontais).
- **Últimos negócios**: tabela curta com os 5 de `criado_em` mais recente (título, cliente, valor, etapa).

Notas de cálculo:
- A variação da receita compara o mês corrente **até hoje** com o mês anterior **inteiro**
  (por isso tende a aparecer negativa no começo do mês; é aceito). Mês anterior sem receita →
  variação mostrada como "—". Sem negócios fechados em 90 dias → taxa de conversão "—".
- As consultas trazem todas as linhas do usuário e calculam no servidor. O PostgREST limita
  respostas a 1000 linhas por padrão: suficiente para ~150 negócios; se os dados crescerem,
  migrar os cálculos para uma view/função SQL.

### 5.5 Página "Clientes" (`/dashboard/clientes`)
- Tabela: Nome, Empresa, Cidade/UF, Status (badge), Cliente desde, ações (editar, excluir).
- Busca por nome ou empresa; filtro por status.
- Botão "+ Novo cliente" abre formulário (modal/painel) com validação
  (nome obrigatório; e-mail válido se preenchido).
- Editar usa o mesmo formulário. Excluir pede confirmação; excluir um cliente
  exclui também seus negócios (com aviso no texto de confirmação).
- Paginação simples quando passar de ~20 linhas.
- Feedback de sucesso/erro por toast.

### 5.6 Página "Negócios" (`/dashboard/negocios`)
- Quadro kanban com seis colunas: **Lead → Contato → Proposta → Negociação → Ganho / Perdido**.
- Cabeçalho da coluna: nome, quantidade e soma dos valores.
- Cartão: título, valor em R$, nome do cliente, data prevista de fechamento.
- Arrastar cartão para outra coluna atualiza `etapa` no banco (atualização otimista;
  se falhar, o cartão volta e aparece um toast de erro).
  Ao entrar em Ganho/Perdido, `fechado_em` recebe a data atual; ao sair dessas colunas, volta a nulo.
- "+ Novo negócio" e clique no cartão para editar (título, valor, cliente, etapa, data prevista) ou excluir.
- Colunas Ganho/Perdido podem ficar longas: mostrar os fechados dos últimos 90 dias.
- Dentro de cada coluna, cartões ordenados por `criado_em` decrescente (mais novos em cima).

**Ações que alteram dados (Clientes e Negócios):** todo update/delete pede a linha de volta
(`.select()`) e só responde sucesso se uma linha foi de fato alterada; 0 linhas (id inexistente
ou bloqueado pelo RLS) vira erro "Registro não encontrado."

### 5.7 Modelo de dados (Supabase / Postgres)

`clientes`
| coluna | tipo | notas |
|---|---|---|
| id | uuid PK | default `gen_random_uuid()` |
| owner_id | uuid | FK `auth.users`, default `auth.uid()` |
| nome | text | obrigatório |
| empresa | text | |
| email | text | |
| telefone | text | |
| cidade | text | |
| uf | char(2) | |
| status | text | `ativo` \| `prospecto` \| `inativo` (check constraint ou enum) |
| criado_em | timestamptz | default `now()` |

`negocios`
| coluna | tipo | notas |
|---|---|---|
| id | uuid PK | default `gen_random_uuid()` |
| owner_id | uuid | FK `auth.users`, default `auth.uid()` |
| cliente_id | uuid | FK `clientes.id`, `on delete cascade`, NOT NULL |
| titulo | text | obrigatório |
| valor | numeric(12,2) | ≥ 0 |
| etapa | text | `lead` \| `contato` \| `proposta` \| `negociacao` \| `ganho` \| `perdido` |
| previsao_fechamento | date | |
| fechado_em | timestamptz | preenchido só em ganho/perdido |
| criado_em | timestamptz | default `now()` |
| atualizado_em | timestamptz | `not null default now()`; atualizado por trigger em UPDATE |

**Segurança (RLS):** RLS ligado nas duas tabelas; políticas de select/insert/update/delete
`to authenticated` permitem apenas linhas com `owner_id = auth.uid()`. Em `negocios`, as
políticas de insert/update também exigem que `cliente_id` pertença a um cliente do mesmo dono
(`exists (select 1 from clientes c where c.id = cliente_id and c.owner_id = auth.uid())`),
porque a checagem de chave estrangeira ignora o RLS.
A migração concede explicitamente `grant select, insert, update, delete on public.clientes,
public.negocios to authenticated` (o Supabase pode não expor tabelas novas à API por padrão)
e faz `revoke all on public.clientes, public.negocios from anon` (defesa extra além do RLS).
A chave `service_role` nunca vai para o navegador nem para variáveis `NEXT_PUBLIC_*`.

**Schema versionado** em arquivos de migração SQL no repositório (Supabase CLI),
para que o banco possa ser recriado.

### 5.8 Dados fictícios (seed)
- ~100 clientes com nomes, empresas e cidades brasileiras plausíveis; mistura de status
  (maioria ativo).
- ~150 negócios distribuídos pelos últimos 12 meses, valores entre ~R$ 2 mil e ~R$ 60 mil,
  com tendência de crescimento na receita mensal para o gráfico ter forma.
- Datas relativas a "hoje" no momento do seed, para o dashboard sempre parecer atual.
- O seed atribui os dados ao usuário único (pelo e-mail dele) e pode ser rodado de novo
  (limpa e recria os dados desse usuário).
- O seed roda no SQL Editor como `postgres`, onde `auth.uid()` é nulo: ele **preenche
  `owner_id` explicitamente** (id buscado pelo e-mail) em todas as inserções das duas tabelas,
  sem depender do default.

### 5.9 Publicação
- Repositório git local (branch `main`) → GitHub (**repositório público**, decisão do usuário:
  nada secreto é commitado, e o Easypanel lê o código sem token) → serviço "App" no Easypanel
  apontando para o repositório, com build pelo **`Dockerfile`** do projeto.
- `next.config` com `output: 'standalone'`; `Dockerfile` multi-stage (deps → build → runner)
  sobre **`node:26-slim`** (Debian/glibc, não Alpine), rodando como usuário não-root, escutando
  na porta `3000` (`HOSTNAME=0.0.0.0`). Incluir `.dockerignore`.
- **Lockfile gerado no Windows:** o Tailwind usa binários nativos por plataforma
  (`lightningcss`, `@tailwindcss/oxide`) e um `package-lock.json` criado no Windows pode não
  trazer as variantes Linux, quebrando o `npm ci` no container. Por isso o build Docker é
  testado **cedo** (logo após o esqueleto do projeto), não só na publicação. Se falhar por
  módulo nativo: instalar explicitamente os pacotes Linux faltantes como dependências
  opcionais ou regenerar o lockfile num ambiente Linux (WSL/container).
- Variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY` (chave pública)
  são embutidas **no build**: o `Dockerfile` as recebe como `ARG`. O estágio de build
  **falha com mensagem clara** se alguma estiver vazia
  (`RUN test -n "$NEXT_PUBLIC_SUPABASE_URL" && test -n "$NEXT_PUBLIC_SUPABASE_ANON_KEY"`),
  para não gerar um site que "builda" mas tem o login quebrado. No Easypanel, as variáveis vão
  em Environment; confirmar na interface atual se ele as repassa como build args
  automaticamente ou se há um campo próprio de Build Args, e documentar o caminho real.
- Domínio e HTTPS configurados no Easypanel. No Supabase (Authentication → URL Configuration),
  cadastrar a URL do domínio publicado: recomendado, mas não essencial, porque não há fluxos
  por e-mail (cadastro ou recuperação de senha).
- Redeploy: webhook de deploy do Easypanel acionado pelo GitHub, ou botão "Deploy" manual.
- Um `README.md` em português explicando: como rodar localmente, como criar o usuário,
  como rodar o seed e como publicar no Easypanel (passo a passo, incluindo build args).

## 6. Deixado ao construtor
- Estrutura de pastas, nomes de componentes, uso de Server Actions vs. rotas de API.
- Bibliotecas auxiliares menores (ex.: validação com zod, toasts com sonner, geração do seed).
- Detalhes finos de espaçamento, tipografia, animações e estados vazios/carregamento.
- Como calcular os indicadores (consultas no servidor, views ou funções SQL), desde que
  venham do banco.
- Estratégia de testes, mantida proporcional a um projeto de prática (priorizar a lógica
  dos indicadores e a proteção de rotas).
- Ordem das etapas, contanto que haja um momento cedo em que o login funcione ponta a ponta.

## 6.1 Decisões do Claude após revisão (o usuário pode corrigir)
- **Fluxo do Supabase:** trabalhar só com o projeto hospedado (Supabase CLI com `link` + `db push`),
  sem stack local (que exigiria Docker). O seed é um script SQL que encontra o usuário pelo e-mail,
  rodado no SQL Editor ou pela CLI, para a chave `service_role` nunca entrar no app.
- **Fuso horário:** "mês corrente", "últimos 12 meses" e "últimos 90 dias" calculados em
  `America/Sao_Paulo`, não em UTC.
- **Ordem no kanban:** sem coluna de posição; cartões ordenados por `criado_em` decrescente
  dentro da coluna (arrastar muda só a etapa, não reordena dentro da coluna).
- **Verificação de RLS:** o script que confere que a chave pública sem login não vê dados envia
  só o cabeçalho `apikey` (e `Authorization: Bearer` apenas se a chave for um JWT `eyJ…`),
  para funcionar com chaves *publishable* e *anon*.
- **Cliente do negócio:** `negocios.cliente_id` obrigatório (NOT NULL).
- **Funil:** a barra "Ganho" usa a mesma janela de 90 dias do quadro.
- **README:** avisar que projetos gratuitos do Supabase pausam após ~1 semana sem uso, e
  como reativar.

- **Comandos interativos do Supabase:** `supabase login`, `link` (pede a senha do banco) e
  `db push` (pede confirmação) são rodados pelo próprio usuário no terminal da sessão.
- **Verificações no navegador que exigem login:** o próprio usuário digita e-mail e senha no
  navegador; o Claude continua a partir da sessão aberta. A senha nunca é passada ao Claude
  nem gravada em arquivo.

## 7. Passos manuais do usuário (o construtor deve guiar)
1. Criar conta no Supabase e um projeto; copiar URL e chave pública.
2. Criar o próprio usuário (e-mail + senha) no painel e desativar cadastros públicos.
3. Criar conta no GitHub (se não tiver) e um repositório **público**; enviar o código.
4. No Easypanel: criar o serviço App ligado ao repositório, informar build args/variáveis,
   configurar domínio e (opcional) o webhook de deploy automático.
