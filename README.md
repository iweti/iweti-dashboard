# IWETI Dashboard

Painel interno da IWETI. Esta entrega inclui o login, o encerramento da sessão e uma página protegida.

Requer Node.js 22.18+ e PostgreSQL. Copie `.env.example` para `.env.local`, informe a conexão e gere o segredo de autenticação com `openssl rand -base64 32`. Aplique o esquema antes de iniciar.

```sh
npm ci
npm run db:migrate
npm run dev
```

Abra `http://127.0.0.1:3000`. O login exige uma conta existente no banco do dashboard. Veja a nota `iweti-dashboard/iweti-dashboard.md` no [vault IWETI](https://github.com/iweti/iweti-obsidian).
