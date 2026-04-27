# durak

Online Durak. Fast, browser-based, free to play.

Work in progress.

- Client: https://durak-icfred.web.app
- Worker: https://durak-server.REDACTED.workers.dev

## Local dev

```sh
pnpm install
pnpm typecheck
pnpm lint

# client (vite, http://localhost:5173)
pnpm --filter @durak/client dev

# server (wrangler + durable object, http://localhost:8787)
pnpm --filter @durak/server dev

# firebase emulators (auth :9099, firestore :8080, hosting :5000, ui :4000)
pnpm exec firebase emulators:start
```

## Deploy

Worker (Cloudflare):

```sh
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
pnpm --filter @durak/server exec wrangler deploy
```

Client (Firebase Hosting):

```sh
pnpm --filter @durak/client build
pnpm exec firebase deploy --only hosting
```

Firestore rules:

```sh
pnpm exec firebase deploy --only firestore:rules
```
