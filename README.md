# IWETI Dashboard

Painel interno da IWETI. Esta entrega inclui o login, o encerramento da sessão e uma página protegida.

Requer Node.js 22.18+. Use `.env.example` como referência para configurar a conta do painel em `.env.local`:

- `DASHBOARD_EMAIL` define o e-mail da conta. O servidor ignora maiúsculas e espaços nas extremidades do e-mail.
- `DASHBOARD_PASSWORD` define a senha de 8 a 128 caracteres. A comparação preserva maiúsculas e espaços.
- `AUTH_SECRET` assina as sessões. Gere um segredo com `openssl rand -base64 32`.
- `DASHBOARD_ORIGIN` define a origem do painel. Use `http://127.0.0.1:3000` localmente e a origem HTTPS do painel no Vercel.

```sh
npm ci
npm run dev
```

Abra `http://127.0.0.1:3000` e entre com a conta configurada. O servidor compara as credenciais e emite um cookie de sessão assinado válido por até oito horas. Ao sair, o navegador remove o cookie. Uma cópia do cookie permanece válida até expirar ou até que o servidor passe a usar novas credenciais ou um novo segredo. Cada processo do servidor aceita dez tentativas de login por minuto, compartilhadas pela conta.

## Produção

Configure as mesmas variáveis de login no ambiente correspondente do Vercel antes de publicar. A primeira publicação com login por ambiente exige uma nova entrada de quem estiver com uma sessão anterior.

O blog usa PostgreSQL via `DATABASE_URL`. Para preparar um banco para o blog, execute `npm run db:migrate` com a conexão administrativa do ambiente de destino.

Execute `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check` e `npm run build` para validar. A documentação central fica no [vault IWETI](https://github.com/iweti/iweti-obsidian).
