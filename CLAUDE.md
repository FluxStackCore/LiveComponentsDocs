# livecomponentsdocs — contexto para IAs

Projeto criado com FluxStack v1.25.0. Modo de renderização: SPA (`RSC_ENABLED=false`) — Vite + React Router, sem render no servidor.

## Stack
- **Runtime:** Bun (>= 1.2)
- **Backend:** Elysia (HTTP + WebSocket), Swagger em `/swagger`
- **Frontend:** React 19 + Vite + Tailwind CSS 4; RSC via `@vitejs/plugin-rsc`
- **Type safety:** Eden Treaty (tipos do server inferidos no client)
- **Realtime:** Live Components (`@fluxstack/live ^0.12.2`) — WebSocket ou SSE, msgpack

## Comandos
```bash
bun run dev            # full-stack em http://localhost:3000
bun run dev:backend    # só backend
bun run dev:frontend   # só frontend (Vite)
bun run build          # build de produção (dist/); falha com erro de tipo
bun run start          # roda o build (NODE_ENV=production)
bun test               # testes (tests/), no Bun: bun:sqlite e os demais módulos dele funcionam
bunx tsc --noEmit      # type check
bun run make:component # scaffold de Live Component
```

## Onde fica cada coisa
| O quê | Onde |
|---|---|
| Páginas (roteamento por arquivo, RSC) | `app/client/src/pages/` — `index.tsx` → `/`, `sobre.tsx` → `/sobre`, `[slug].tsx` → `/:slug`, `(grupo)/x.tsx` → `/x` |
| Telas especiais por pasta | `_layout.tsx`, `_loading.tsx`, `_error.tsx` (client), `_not-found.tsx`; `notFound()`/`redirect()` em `framework/control-flow` |
| Título e SEO da página | `export const metadata: Metadata = { title, description, canonical, openGraph, robots }`, ou função dos params; tipo em `framework/routes`. `/sitemap.xml` e `/robots.txt` são automáticos; defina `APP_URL` |
| Site em vários idiomas | `app/client/src/messages/index.ts` com `createI18n` de `framework/i18n`: `/sobre` e `/en/sobre`, `getT('grupo')('chave')`, links com `href('/sobre')`; tela client recebe `t.texts` por prop e usa `createT`. Exemplo no topo de `framework/i18n.tsx` |
| Página para quem está logado | `export const cache = false` e `currentUser()`/`pageRequest()` de `@server/page`; sem a linha, a página é igual para todos e `currentUser()` lança |
| Imagens | `import capa from './capa.jpg?image'` e `<Image src={capa} alt="..." />`, de `framework/Image`; `bun add -d sharp` para gerar tamanhos menores no build |
| Server Actions | arquivo `actions.ts` com `'use server'` ao lado da página; exemplos em `pages/blog/` e `pages/entrar/` |
| Infra de RSC (entries, rotas, navegação) | `app/client/src/framework/` |
| Componentes client de Live | `app/client/src/live/` (`'use client'`, usam `Live.use()`) |
| Live Components (server) | `app/server/live/` — salas tipadas em `app/server/live/rooms/` |
| Rotas REST (Elysia) | `app/server/routes/`; entrada do server em `app/server/index.ts` |
| Trabalho em segundo plano | `after()` (depois da resposta; uma queda perde) e `defineJob()` (fila, novas tentativas, `every: '0 3 * * *'`) de `@server/background`. Cada tarefa num arquivo de `app/server/jobs/`, exportado no `index.ts` |
| Acompanhar em produção | `/api/metrics` (Prometheus) e `/api/jobs` com `MONITORING_TOKEN`; `LOG_FORMAT=json`; `onError()` de `@core/server/monitoring` manda os erros a um serviço |
| Auth (Guard + Provider) | `app/server/auth/` |
| Contas e sessões | na memória, somem ao reiniciar; para guardar, `initAuth({ provider, sessionStore })` em `app/server/index.ts` |
| Configuração declarativa | `config/` (+ `config/system/`) lida do `.env` |
| Framework (não edite) | `core/` |
| Plugins locais | `plugins/` — registre com `framework.use()` em `app/server/index.ts` (não há auto-discovery) |

`App.tsx`/`main.tsx` (React Router) só valem no modo SPA; com RSC ligado as rotas vêm de `pages/`.

## Servidor e navegador
- Página é server component: lê dados direto (`@server/...`). Hook, evento ou `Live.use()` pedem um arquivo que comece com `'use client'`.
- Client component não importa valor de `app/server/`, `config/` nem de `bun:*`/`node:*`: o build recusa. Use `import type`, props, a API ou uma Server Action. Exceção: Live Components.

## Server Actions
```ts
'use server'
import { parseInput, t } from '@server/action'      // também: actionRequest() (cookies, IP)
import { currentUser } from '@server/auth/action'
import { revalidateTag } from '@server/cache'

export async function rename(_state: { error?: string }, form: FormData) {
  if (!(await currentUser())) return { error: 'Entre na sua conta.' }
  const input = parseInput(t.Object({ name: t.String({ minLength: 1, error: 'Informe o nome.' }) }), form)
  if (!input.ok) return { error: input.errors.name ?? 'Dados inválidos.' }
  // ...grava input.data.name...
  await revalidateTag('profile')                    // a tela já volta atualizada
  return {}
}
// client: const [state, action] = useActionState(rename, {}); <form action={action}>
```
- **Toda ação é um endpoint público**: login, permissão e validação ficam DENTRO dela.
- Um arquivo `'use server'` publica tudo que exporta. `.bind()` e campos escondidos vão legíveis no HTML.

## Live Components
```ts
// app/server/live/Counter.ts
export class Counter extends LiveComponent<{ count: number }> {
  static componentName = 'Counter'
  static defaultState = { count: 0 }
  static publicActions = ['increment'] as const
  increment() { this.state.count++ }
}
// client: const counter = Live.use(Counter); counter.$state.count; counter.increment()
```
- Quem entrou no site está em `this.$auth.session` (`id`, `name`, `roles`); proteja com `static auth = { required: true }` ou `{ roles: ['admin'] }`.
  Mudou papel, nome ou senha de alguém? `await accountChanged(userId)` (`@server/auth/live`) atualiza as telas abertas.
- `this.state` sincroniza com o client; `this.$private` nunca sai do server; `this.$auth` é read-only.
- Só métodos listados em `publicActions` podem ser chamados pelo client.

## Transporte do Live
- `VITE_LIVE_TRANSPORT` (client), definido em `app/client/src/framework/liveTransport.ts`:
  - `sse` (padrão): SSE, e cai para HTTP puro se não conectar. Serve para a maioria dos apps.
  - `websocket`: latência mínima (jogos, cursor ao vivo, muitas actions/s); cai para SSE e depois HTTP.
  - `http`: só long-polling + POST.
- Server: `LIVE_SSE_ENABLED` (`/api/live/sse`) e `LIVE_HTTP_ENABLED` (`/api/live/http`), ambos padrão `true`.
  WebSocket sempre ativo em `/api/live/ws`.

## Segurança (já configurada)
- Produção (`NODE_ENV=production`) exige `JWT_SECRET` e `APP_SESSION_SECRET` no `.env` — o boot falha sem eles.
- `DevAuthProvider` (tokens de demo) nunca é registrado em produção; em dev, `DEV_AUTH_ENABLED=false` desliga.
- CSRF (double-submit) via `@fluxstack/plugin-csrf-protection`. Atrás de um proxy seu, com HTTPS, use `TRUST_PROXY=true`.

## Atualizar o FluxStack
O framework está copiado aqui, e atualizar é um merge. Com tudo commitado:
```bash
bun run cli upgrade --dry-run    # mostra o que mudaria; não escreve nada
bun run cli upgrade              # atualiza num branch novo e roda tipos, testes e build
```
- Conflito: resolva, `git add` e rode o `--continue` que ele mostra (pelo `bunx`: com `core/` em conflito, a CLI do projeto não abre).
- O `.env` não muda: leia as variáveis novas e as mudanças que pedem atenção, que ele lista.
- `dev` e `build` avisam, uma vez por dia, de falha de segurança conhecida nas dependências. Só nome e versão do que veio do npm público saem da máquina; `SECURITY_CHECK=false` desliga.

## Documentação
- Live Components (API completa, transportes, auth): https://github.com/FluxStackCore/fluxstack-live/tree/main/specs
- Framework FluxStack (backend, RSC, plugins): https://github.com/FluxStackCore/FluxStack/blob/main/specs/README.md
