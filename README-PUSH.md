# Janela.io — Web Push / Bloco 1

## Dependências

```powershell
npm install web-push
npm install -D @types/web-push
```

## Chaves VAPID

Gere uma única vez:

```powershell
npx web-push generate-vapid-keys
```

Adicione ao `.env.local`:

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
VAPID_SUBJECT=mailto:SEU_EMAIL
SUPABASE_SERVICE_ROLE_KEY=...
PUSH_CRON_SECRET=UMA_CHAVE_LONGA_E_ALEATORIA
```

Nunca coloque `VAPID_PRIVATE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` ou
`PUSH_CRON_SECRET` em variáveis `NEXT_PUBLIC_*`.

## Migration

Aplicar:

`supabase/migrations/20261103_000018_push_notifications.sql`

## Rotas

- `GET/POST/DELETE /api/push/subscription`
- `POST /api/push/admin/send`
- `POST /api/push/daily`
- `/admin/notifications`

## Service Worker

`public/sw.js`

## Componente de usuário

`src/components/notifications/NotificationSettings.tsx`

Ele está pronto, mas deve ser encaixado na UI atual do Perfil e/ou no
resultado do Daily somente sobre os arquivos atuais do projeto.

## Cron recomendado

Depois de validar localmente e publicar, configure Supabase Cron para
chamar:

`POST https://janelaio.vercel.app/api/push/daily`

no minuto 5 de cada hora.

A rota verifica `America/Sao_Paulo` e só envia quando a hora local é 00.
A chave `daily:YYYY-MM-DD` evita duplicação.

Header:

`Authorization: Bearer <PUSH_CRON_SECRET>`
