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

## A sua configuração

Um valor do seu projeto ganha um arquivo em `config/`. O tipo, o padrão e a conferência ficam num lugar só:

```ts config/loja.config.ts
import { config, defineConfig } from '@core/config/define'

export const lojaConfig = defineConfig({
  frete: config.number('LOJA_FRETE', 20),
})
```

Exporte-o de `config/index.ts`, e um valor errado impede o servidor de ligar, como os outros:

```ts config/index.ts mudar
 export { appConfig } from './system/app.config'
+export { lojaConfig } from './loja.config'
```

No código: `import { lojaConfig } from '@config'`.

As configurações abaixo são do framework. Os campos moram no pacote, e daqui você muda o **valor**, no `.env`. Trocar uma delas em `config/index.ts` não tem efeito: o framework não lê de lá.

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
| `SERVER_REUSE_PORT` | `false` | Duas versões na mesma porta, para [trocar sem parar](/docs/guias/trocar-de-versao#sem-proxy-no-linux) |

## Cabeçalhos de segurança

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `SECURITY_HSTS_MAX_AGE` | `15552000` | Segundos em que o navegador só aceita HTTPS. `0` não manda |
| `SECURITY_FRAME_OPTIONS` | `DENY` | Quem mostra o site num `<iframe>`: `SAMEORIGIN` ou `off` liberam |
| `SECURITY_COOP` | `same-origin-allow-popups` | Isolamento entre janelas |
| `SECURITY_CSP` | vazio | `padrao` manda a política pronta. [Como ligar](/docs/guias/publicar#cabecalhos-de-seguranca) |
| `SECURITY_CSP_REPORT_ONLY` | `false` | Só avisa o que ela bloquearia |

## Segredos

| Variável | Para quê |
| --- | --- |
| `LIVE_STATE_SECRET` | Assina o estado guardado no navegador. Vazia, ele se perde a cada deploy |
| `RSC_ACTIONS_KEY` | Cifra o que uma ação captura. 32 bytes em base64 |
| `MONITORING_TOKEN` | Abre `/api/metrics` e `/api/jobs` em produção |
| `LIVE_API_TOKEN` | Abre `/api/rooms/*` e `/api/live/stats` em produção |

Nenhum é obrigatório para ligar. `JWT_SECRET` e `APP_SESSION_SECRET`, das versões antigas, não fazem mais nada: apague-os.

## Páginas e cache

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `RSC_ENABLED` | `true` | `false` transforma o projeto em SPA |
| `RSC_PRERENDER` | `true` | `false`: o build não gera páginas |
| `RSC_CACHE_TTL` | `60` | Prazo padrão do cache, em segundos |
| `RSC_CACHE_SWR` | `60` | Quanto a cópia vencida ainda serve, enquanto a nova é feita |
| `TYPED_LINKS` | `true` em projeto novo | [Link conferido](/docs/guias/paginas#links-conferidos) pelo TypeScript |
| `RSC_SITEMAP` | `true` | `/sitemap.xml` e `/robots.txt` |
| `CACHE_MAX_BYTES` | `33554432` | Memória de cada cache |

## Login e banco

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `AUTH_DEFAULT_GUARD` | `session` | `token` devolve um token em vez de cookie |
| `SESSION_LIFETIME` | `7200` | Segundos sem uso até a sessão vencer |
| `SESSION_MAX_LIFETIME` | `604800` | Segundos até vencer, mesmo em uso |
| `AUTH_REGISTRATION` | `open` | `closed` fecha o cadastro |
| `AUTH_EMAILS_PER_HOUR` | `5` | Mensagens de cada tipo para um endereço, por hora |
| `AUTH_RATE_LIMIT_MAX_ATTEMPTS` | `5` | Tentativas de senha por minuto |
| `AUTH_FAILED_LOGINS_PER_ACCOUNT` | `100` | Erros de senha numa conta, por dia, de qualquer lugar |
| `AUTH_REGISTRATIONS_PER_HOUR` | `20` | Contas novas por IP, por hora |
| `SQLITE_FILE` | `data/app.sqlite` | Arquivo do banco, com `--db sqlite` |
| `DATABASE_URL` | vazio | Endereço do banco, com `--db postgres` |
| `DATABASE_POOL_MAX` | `10` | Conexões ao Postgres por processo |

## Tempo real

| Variável | Padrão | O que faz |
| --- | --- | --- |
| `VITE_LIVE_TRANSPORT` | `sse` | `websocket` para o menor atraso |
| `LIVE_SSE_ENABLED`, `LIVE_HTTP_ENABLED` | `true` | Os caminhos que o servidor aceita |
| `LIVE_UPLOAD_MAX_FILE_MB` | `50` | Maior arquivo, no envio em pedaços |
| `LIVE_UPLOAD_USER_MB_PER_DAY`, `LIVE_UPLOAD_IP_MB_PER_DAY` | `500` | Cota por dia de quem entrou, e por IP de quem não |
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

São mais de cem. Uma variável antiga que não muda nada é listada quando o servidor liga. Todas estão na [referência do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/config/environment-vars.md), e cada uma é declarada em `node_modules/fluxstack/config/system/`.
