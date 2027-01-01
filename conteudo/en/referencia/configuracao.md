---
titulo: Configuration
descricao: The .env variables you are most likely to change.
---

The settings are read from `.env` and checked when the server starts. An invalid value stops it from starting, with the name of the variable and what it accepts. An empty variable counts as not set.

In your code, read from `@config`, and not from `process.env`:

```ts app/server/version.ts
import { appConfig } from '@config'

export const signature = `${appConfig.name} ${appConfig.version}`
```

> [!ATENCAO]
> Whatever starts with `VITE_` goes to the browser, in the build. Never put a secret there.

## Your own configuration

A value of your project gets a file in `config/`. The type, the default and the check live in one place:

```ts config/store.config.ts
import { config, defineConfig } from '@core/config/define'

export const storeConfig = defineConfig({
  shipping: config.number('STORE_SHIPPING', 20),
})
```

Export it from `config/index.ts`, and a wrong value stops the server from starting, like the others:

```ts config/index.ts mudar
 export { appConfig } from './system/app.config'
+export { storeConfig } from './store.config'
```

In the code: `import { storeConfig } from '@config'`.

The settings below belong to the framework. The fields live in the package, and on your side you change the **value**, in `.env`. Replacing one of them in `config/index.ts` has no effect: the framework does not read from there.

## App and server

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | Port |
| `APP_URL` | empty | Public address, for search engines, social networks and the sitemap |
| `APP_LANG` | `pt-BR` | Language of the pages, in a site with a single language |
| `TRUST_PROXY` | `false` | How many proxies of yours are in front. `true` is one |
| `CORS_ORIGINS` | `localhost` | Other sites that may call your API |
| `MAX_REQUEST_BODY_BYTES` | `10485760` | Largest request body |
| `SHUTDOWN_TIMEOUT_MS` | `8000` | How long to wait for requests in progress when shutting down |
| `HTTP_COMPRESSION` | `true` | `false` leaves compression to the proxy |
| `SWAGGER_ENABLED` | Only in development | `/swagger` |
| `SERVER_REUSE_PORT` | `false` | Two versions on the same port, to [switch without stopping](/docs/guias/trocar-de-versao#sem-proxy-no-linux) |

## Security headers

| Variable | Default | What it does |
| --- | --- | --- |
| `SECURITY_HSTS_MAX_AGE` | `15552000` | Seconds during which the browser only accepts HTTPS. `0` does not send it |
| `SECURITY_FRAME_OPTIONS` | `DENY` | Who may show the site in an `<iframe>`: `SAMEORIGIN` or `off` allow it |
| `SECURITY_COOP` | `same-origin-allow-popups` | Isolation between windows |
| `SECURITY_CSP` | empty | `padrao` ("default") sends the ready-made policy. [How to turn it on](/docs/guias/publicar#cabecalhos-de-seguranca) |
| `SECURITY_CSP_REPORT_ONLY` | `false` | Only reports what it would block |

## Secrets

| Variable | What for |
| --- | --- |
| `LIVE_STATE_SECRET` | Signs the state kept in the browser. Empty, it is lost on every deploy |
| `RSC_ACTIONS_KEY` | Encrypts what an action captures. 32 bytes in base64 |
| `MONITORING_TOKEN` | Opens `/api/metrics` and `/api/jobs` in production |
| `LIVE_API_TOKEN` | Opens `/api/rooms/*` and `/api/live/stats` in production |

None is required to start. `JWT_SECRET` and `APP_SESSION_SECRET`, from old versions, no longer do anything: delete them.

## Pages and cache

| Variable | Default | What it does |
| --- | --- | --- |
| `RSC_ENABLED` | `true` | `false` turns the project into an SPA |
| `RSC_PRERENDER` | `true` | `false`: the build does not generate pages |
| `RSC_CACHE_TTL` | `60` | Default cache lifetime, in seconds |
| `RSC_CACHE_SWR` | `60` | How long the expired copy is still served, while the new one is made |
| `TYPED_LINKS` | `true` in a new project | [Links checked](/docs/guias/paginas#links-conferidos) by TypeScript |
| `RSC_SITEMAP` | `true` | `/sitemap.xml` and `/robots.txt` |
| `CACHE_MAX_BYTES` | `33554432` | Memory of each cache |

## Login and database

| Variable | Default | What it does |
| --- | --- | --- |
| `AUTH_DEFAULT_GUARD` | `session` | `token` returns a token instead of a cookie |
| `SESSION_LIFETIME` | `7200` | Seconds without use until the session expires |
| `SESSION_MAX_LIFETIME` | `604800` | Seconds until it expires, even in use |
| `AUTH_REGISTRATION` | `open` | `closed` closes sign-up |
| `AUTH_EMAILS_PER_HOUR` | `5` | Messages of each kind to one address, per hour |
| `AUTH_RATE_LIMIT_MAX_ATTEMPTS` | `5` | Password attempts per minute |
| `AUTH_FAILED_LOGINS_PER_ACCOUNT` | `100` | Wrong passwords on one account, per day, from anywhere |
| `AUTH_REGISTRATIONS_PER_HOUR` | `20` | New accounts per IP, per hour |
| `SQLITE_FILE` | `data/app.sqlite` | Database file, with `--db sqlite` |
| `DATABASE_URL` | empty | Database address, with `--db postgres` |
| `DATABASE_POOL_MAX` | `10` | Postgres connections per process |

## Real time

| Variable | Default | What it does |
| --- | --- | --- |
| `VITE_LIVE_TRANSPORT` | `sse` | `websocket` for the lowest delay |
| `LIVE_SSE_ENABLED`, `LIVE_HTTP_ENABLED` | `true` | The paths the server accepts |
| `LIVE_UPLOAD_MAX_FILE_MB` | `50` | Largest file, in chunked uploads |
| `LIVE_UPLOAD_USER_MB_PER_DAY`, `LIVE_UPLOAD_IP_MB_PER_DAY` | `500` | Daily quota for each signed-in person, and per IP for everyone else |
| `LIVE_LOGGING` | off | Real-time log: `true`, or `lifecycle,rooms,messages` |

## Log and jobs

| Variable | Default | What it does |
| --- | --- | --- |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` or `error` |
| `LOG_FORMAT` | `pretty` | `json` for a collector |
| `SLOW_REQUEST_MS` | `1000` in production | Whatever takes longer goes to the log |
| `JOBS_CONCURRENCY` | `5` | Jobs at the same time |

## Plugins

A plugin is added with `.use()` in `app/server/index.ts`. There is no automatic discovery. The ones from npm also have to be in `PLUGINS_ALLOWED`, and `bun run cli plugin:add name` takes care of that.

The project already comes with protection against forged submissions (CSRF), which the `CSRF_*` variables adjust.

## Full list

There are more than a hundred. An old variable that changes nothing is listed when the server starts. They are all in the [repository reference](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/config/environment-vars.md), and each one is declared in `node_modules/fluxstack/config/system/`.
