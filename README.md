# IWETI Dashboard

Painel interno da IWETI. Esta entrega inclui o login, o encerramento da sessão e uma página protegida.

Requer Node.js 22.18+. Copie `.env.example` para `.env.local` e configure:

- `DASHBOARD_EMAIL`: e-mail da conta única do painel.
- `DASHBOARD_PASSWORD`: senha entre 12 e 128 caracteres.
- `AUTH_SECRET`: segredo de pelo menos 32 caracteres; gere com `openssl rand -base64 32`.
- `AUTH_URL`: origem do painel. Use HTTPS em produção; HTTP é permitido apenas em localhost fora da Vercel.

As credenciais são verificadas no servidor. Não há banco, cadastro ou migrações.

```sh
npm ci
npm run dev
```

Abra `http://127.0.0.1:3000`. A sessão usa cookie assinado `HttpOnly`, `SameSite=Lax` e `Secure` em HTTPS, com validade máxima de oito horas sem renovação. Sair remove o cookie do navegador. Alterar e-mail, senha ou segredo e reiniciar o servidor invalida as sessões anteriores.

O login aceita dez tentativas por minuto por processo, compartilhadas pela conta única. Em múltiplas instâncias, configure também limitação de tentativas na infraestrutura. O logout não revoga cópias de um cookie já emitido; elas expiram em até oito horas ou após a troca das credenciais.

Execute `npm test`, `npm run lint`, `npm run typecheck`, `npm run format:check` e `npm run build` para validar. A documentação central fica no [vault IWETI](https://github.com/iweti/iweti-obsidian).
