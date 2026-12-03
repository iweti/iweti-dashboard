# IWETI Dashboard

Painel interno da IWETI. Esta entrega inclui o login, o encerramento da sessão e uma página protegida.

Requer Node.js 22.18+ e PostgreSQL. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL` e `DASHBOARD_ORIGIN`. Aplique o esquema antes de iniciar.

```sh
npm ci
npm run db:migrate
npm run dev
```

Abra `http://127.0.0.1:3000`. Cada conta contém o e-mail e o hash da senha. Para cadastrar uma conta, use uma conexão administrativa e passe a senha pela entrada padrão.

```bash
read -rs -p 'Senha da nova conta: ' IWETI_NOVA_SENHA
printf '\n'
printf '%s' "$IWETI_NOVA_SENHA" | npm run db:create-user -- pessoa@example.com
unset IWETI_NOVA_SENHA
```

## Produção

Antes de publicar, execute `npm run db:migrate` com a conexão administrativa do banco de destino. A primeira execução copia as credenciais do Better Auth. As senhas continuam válidas e os usuários precisam entrar novamente.

Na mesma conexão administrativa, conceda ao papel da aplicação acesso às novas tabelas.

```sql
GRANT SELECT ON public.dashboard_users TO iweti_dashboard_app;
GRANT SELECT, INSERT, DELETE ON public.dashboard_sessions TO iweti_dashboard_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.dashboard_login_limits TO iweti_dashboard_app;
```

No Vercel, use `DATABASE_URL` com a conexão do papel da aplicação e `DASHBOARD_ORIGIN` com a origem HTTPS do painel. A variável anterior `BETTER_AUTH_URL` também é aceita durante a transição.

Execute `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check` e `npm run build` para validar. A documentação central fica no [vault IWETI](https://github.com/iweti/iweti-obsidian).
