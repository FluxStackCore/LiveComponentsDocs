---
titulo: Configuração
descricao: As variáveis do .env que você tem mais chance de mudar.
---

As configurações são lidas do `.env` e conferidas quando o servidor liga. Um valor inválido impede de ligar, com o nome da variável e o que ela aceita. Uma variável vazia conta como não definida.

No seu código, leia de `@config`, e não de `process.env`:

```ts app/server/versao.ts
import { appConfig } from '@config'

export const assinatura = `${appConfig.name} ${appConfig.version}`
```

> [!ATENCAO]
> O que começa com `VITE_` vai para o navegador, no build. Nunca ponha um segredo ali.

## App e servidor

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `PORT` | `3000` | Porta |
| `APP_URL` | vazio | Endereço público, para buscadores, redes sociais e sitemap |
| `APP_LANG` | `pt-BR` | Idioma das páginas, num site de um idioma só |
| `TRUST_PROXY` | `false` | Quantos proxies seus há na frente. `true` é um |
| `CORS_ORIGINS` | `localhost` | Outros sites que podem chamar a sua API |
| `MAX_REQUEST_BODY_BYTES` | `10485760` | Maior corpo de pedido |
| `SHUTDOWN_TIMEOUT_MS` | `8000` | Quanto esperar os pedidos em andamento ao desligar |
| `HTTP_COMPRESSION` | `true` | `false` deixa a compactação para o proxy |
| `SWAGGER_ENABLED` | Só em desenvolvimento | `/swagger` |

## Segredos

| Variável | Para quê |
| --- | --- |
| `JWT_SECRET` | Obrigatória em produção |
| `APP_SESSION_SECRET` | Obrigatória em produção |
| `LIVE_STATE_SECRET` | Assina o estado guardado no navegador. Vazia, ele se perde a cada deploy |
| `RSC_ACTIONS_KEY` | Cifra o que uma ação captura. 32 bytes em base64 |
| `MONITORING_TOKEN` | Abre `/api/metrics` e `/api/jobs` em produção |
| `LIVE_API_TOKEN` | Abre `/api/rooms/*` e `/api/live/stats` em produção |

## Páginas e cache

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `RSC_ENABLED` | `true` | `false` transforma o projeto em SPA |
| `RSC_PRERENDER` | `true` | `false`: o build não gera páginas |
| `RSC_CACHE_TTL` | `60` | Prazo padrão do cache, em segundos |
| `RSC_SITEMAP` | `true` | `/sitemap.xml` e `/robots.txt` |
| `CACHE_MAX_BYTES` | `33554432` | Memória de cada cache |

## Login

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `AUTH_DEFAULT_GUARD` | `session` | `token` devolve um token em vez de cookie |
| `SESSION_LIFETIME` | `7200` | Segundos sem uso até a sessão vencer |
| `SESSION_MAX_LIFETIME` | `604800` | Segundos até vencer, mesmo em uso |
| `AUTH_RATE_LIMIT_MAX_ATTEMPTS` | `5` | Tentativas de senha por minuto |
| `AUTH_REGISTRATIONS_PER_HOUR` | `20` | Contas novas por IP, por hora |
| `SQLITE_FILE` | `data/app.sqlite` | Arquivo do banco |

## Tempo real

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `VITE_LIVE_TRANSPORT` | `sse` | `websocket` para o menor atraso |
| `LIVE_SSE_ENABLED`, `LIVE_HTTP_ENABLED` | `true` | Os caminhos que o servidor aceita |
| `LIVE_LOGGING` | desligado | Log do tempo real: `true`, ou `lifecycle,rooms,messages` |

## Log e tarefas

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn` ou `error` |
| `LOG_FORMAT` | `pretty` | `json` para um coletor |
| `SLOW_REQUEST_MS` | `1000` em produção | O que passar disso vai para o log |
| `JOBS_CONCURRENCY` | `5` | Tarefas ao mesmo tempo |

## Plugins

Um plugin entra com `.use()` em `app/server/index.ts`. Não há descoberta automática. Os do npm também precisam estar em `PLUGINS_ALLOWED`, e `bun run cli plugin:add nome` cuida disso.

O projeto já vem com proteção contra envio forjado (CSRF), que as variáveis `CSRF_*` ajustam.

## Lista completa

São mais de cem. Todas estão na [referência do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/config/environment-vars.md), e cada uma é declarada em `config/system/`.
