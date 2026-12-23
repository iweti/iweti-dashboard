# Nexus

Painel interno do Workspace IWETI para acompanhar projetos, editar o blog, gerenciar a newsletter e ler mensagens de contato. As páginas e APIs usam Astro com renderização no servidor e executam com Bun.

## Desenvolvimento

Use Bun 1.4.5 ou superior. Copie `.env.example` para `.env.local` e configure a conta do painel.

- `DASHBOARD_EMAIL` define o e-mail da conta. O servidor ignora maiúsculas e espaços nas extremidades do e-mail.
- `DASHBOARD_PASSWORD` define a senha de 8 a 128 caracteres. A comparação preserva maiúsculas e espaços.
- `AUTH_SECRET` assina as sessões. Gere um segredo com `openssl rand -base64 32`.
- `DASHBOARD_ORIGIN` define a origem do painel. Use `http://127.0.0.1:3000` localmente e a origem HTTPS do painel na Vercel.

```sh
bun install --frozen-lockfile
bun run dev
```

Abra `http://127.0.0.1:3000` e entre com a conta configurada. O cookie de sessão assinado é válido por até oito horas. Ao sair, o navegador remove o cookie. Uma cópia do cookie permanece válida até expirar ou até que o servidor passe a usar novas credenciais ou um novo segredo. Cada processo aceita dez tentativas de login por minuto.

Para validar o build de produção localmente, execute `bun run build` e `bun run start`.

## Dados e publicação

O blog usa a tabela `public.nexus_blog_posts` no PostgreSQL. Execute `bun run db:migrate` com a conexão administrativa do banco de destino. A migração também atualiza o esquema antigo e preserva os artigos cadastrados. `bun run db:import-blog` importa o catálogo Markdown do portfólio ou do diretório passado como argumento e mantém os registros já existentes.

No painel, salve a edição em rascunho ou publique uma revisão no portfólio. Para arquivar um artigo que já foi publicado, retire-o do ar e aguarde a confirmação no site. A restauração abre o artigo como rascunho.

A newsletter e as mensagens usam `IWETI_API_URL` e `IWETI_EDITORIAL_API_KEY` para acessar a API IWETI. `BLOG_SITE_URL` aponta para o site público e `BLOG_DEPLOY_HOOK_URL` permite solicitar uma nova geração após publicar ou retirar um artigo.

Configure as variáveis de cada ambiente na Vercel. O projeto usa `bun run build:vercel` para gerar as funções Astro que executam em Bun. No Preview, configure `DASHBOARD_ORIGIN` com a origem HTTPS do painel e `DATABASE_URL` com a conexão de Preview. Use `BLOG_SITE_URL` e `BLOG_DEPLOY_HOOK_URL` do portfólio de Preview. No portfólio, `BLOG_CONTENT_URL` deve apontar para `/api/blog` do painel desse ambiente.

Para Previews protegidos na Vercel, configure `BLOG_SITE_AUTOMATION_SECRET` no dashboard para consultar o manifesto do portfólio e `BLOG_CONTENT_AUTOMATION_SECRET` no portfólio para carregar o catálogo do dashboard. Cada segredo é emitido pelo projeto de destino e usado apenas no servidor.

## Verificação

```sh
bun test
bun run lint
bun run typecheck
bun run format:check
bun run build
bun run build:vercel
```

A documentação central fica no [vault IWETI](https://github.com/iweti/iweti-obsidian).
