# durak

Online Durak. Fast, browser-based, free to play.

Work in progress.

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
