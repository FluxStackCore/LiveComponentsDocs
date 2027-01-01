# Documentação do FluxStack — contexto para IAs

Este é o site da documentação. O texto fica em `conteudo/`, e como mudá-lo está no `README.md`: leia antes de mexer. Todo código mostrado é testado com `scripts/testar-exemplos.ts`, e `bun test` confere links, menu e demonstrações. O site não tem contas: as rotas e as telas de login do modelo ficaram de fora.

Projeto criado com FluxStack 1.27. Modo de renderização: RSC/SSR (`RSC_ENABLED=true`, padrão) — páginas são React Server Components.

## Stack
- **Runtime:** Bun (>= 1.2)
- **Backend:** Elysia (HTTP + WebSocket), Swagger em `/swagger`
- **Frontend:** React 19 + Vite + Tailwind CSS 4; RSC via `@vitejs/plugin-rsc`
- **Type safety:** Eden Treaty (tipos do server inferidos no client)
- **Realtime:** Live Components (`@fluxstack/live ^0.13.0`) — SSE, HTTP ou WebSocket

## Comandos
```bash
bun run dev            # full-stack em http://localhost:3000
bun run dev:backend    # só backend
bun run dev:frontend   # só frontend (Vite); só no modo SPA
bun run build          # build de produção (dist/); falha com erro de tipo
bun run start          # roda o build (NODE_ENV=production)
bun test               # testes (tests/), no Bun: bun:sqlite e os demais módulos dele funcionam
bunx tsc --noEmit      # type check
bun run make:live Nome # cria um Live Component: classe no servidor e tela
```

## Onde fica cada coisa
| O quê | Onde |
|---|---|
| Páginas (roteamento por arquivo, RSC) | `app/client/src/pages/` — `index.tsx` → `/`, `sobre.tsx` → `/sobre`, `[slug].tsx` → `/:slug`, `(grupo)/x.tsx` → `/x` |
| Cabeçalho, rodapé, atributos do `<html>` | `app/client/src/pages/_layout.tsx` (`export const document`) e `components/SiteHeader.tsx`; não edite `framework/` para isso |
| Telas especiais por pasta | `_layout.tsx`, `_loading.tsx`, `_error.tsx` (client), `_not-found.tsx`; `notFound()`/`redirect()` em `framework/control-flow` |
| Título e SEO da página | `export const metadata: Metadata = { title, description, canonical, openGraph, robots }`, ou função dos params; tipo em `framework/routes`. O que é do site todo (`title: { template: '%s | Site', default }`, `openGraph`, `icons`, `manifest`, `themeColor`) vai na `metadata` de `pages/_layout.tsx`. `/sitemap.xml` e `/robots.txt` são automáticos; defina `APP_URL` |
| Site em vários idiomas | `app/client/src/messages/index.ts` com `createI18n` de `framework/i18n`: `/sobre` e `/en/sobre`, `getT('grupo')('chave')`, links com `href('/sobre')`; tela client recebe `t.texts` por prop e usa `createT`. Exemplo no topo de `@core/client/framework/i18n.tsx` |
| Página para quem está logado | `export const cache = false` e `currentUser()`/`pageRequest()` de `@server/page`; sem a linha, a página é igual para todos e `currentUser()` lança |
| Parte de cada pessoa numa página guardada | `const Cart = personal('cart', async (props) => ...)` de `framework/personal`, usada como `<Cart fallback={<a href="/carrinho">Carrinho</a>} />`: só ali dentro `currentUser()` e `pageRequest()` funcionam; a página continua igual para todos e em cache. Props só de dados simples; o `fallback` é o que aparece sem JavaScript |
| Cache de página | `export const cache = { tags: ['posts'] }` (ou `{ revalidate: 60 }`): a cópia serve a todos, inclusive a quem está logado; ao gravar o dado, `await revalidateTag('posts')` de `@server/cache`. Um Live Component ouve a mesma tag com `onRevalidate`. Exemplo em `pages/blog/` |
| Imagens | `import capa from './capa.jpg?image'` e `<Image src={capa} alt="..." />`, de `framework/Image`; `bun add -d sharp` para gerar tamanhos menores no build |
| Scripts de terceiros (analytics, chat) | `<Script src>` ou `<Script id>{codigo}</Script>` de `framework/Script`; um `<script>` com código só roda na primeira visita |
| Server Actions | arquivo `actions.ts` com `'use server'` ao lado da página; exemplos em `pages/blog/` e `pages/entrar/` |
| Links e endereço | `RscLink` (`replace`, `scroll={false}`) de `framework/RscLink`; em tela client, `usePathname()`, `useParams()`, `useSearchParams()`, `useNavigating()` e `useLinkStatus()` de `framework/address`, `navigate()` de `framework/navigation`. Link para página que não existe é erro de tipo; o que só se conhece ao rodar: `endereco as Href`, de `@core/utils/href` |
| Redirecionar, levar ao login, cabeçalhos | `app/server/proxy.ts` com `defineProxy` de `@core/server/proxy`, e `.use(proxy)` em `app/server/index.ts`. Não é a permissão: ela se confere na página, na Server Action, na rota e no Live Component |
| Infra de RSC (entries, rotas, navegação) | `@core/client/framework/`, do framework; `app/client/src/framework/` só aponta para lá, menos `LivePage.tsx` e `LiveShell.tsx`, que são seus |
| Componentes client de Live | `app/client/src/live/` (`'use client'`, usam `Live.use()`) |
| Live Components (server) | `app/server/live/` — salas tipadas em `app/server/live/rooms/` |
| Rotas REST (Elysia) | `app/server/routes/`; entrada do server em `app/server/index.ts` |
| Trabalho em segundo plano | `after()` (depois da resposta; uma queda perde) e `defineJob()` (fila, novas tentativas, `every: '0 3 * * *'`) de `@server/background`. Cada tarefa num arquivo de `app/server/jobs/`, exportado no `index.ts` |
| Publicar | `Dockerfile` na raiz monta a partir do Git; o de `dist/`, a partir do build. Volumes em `/app/data` e `/app/uploads`. O guia por plataforma está no topo do primeiro |
| Saber se pode receber visitas | `/api/ready`: registre com `ready.check(nome, fn)` de `@server/ready` o que o site não pode ficar sem. `/api/health` só diz que o processo está vivo |
| Acompanhar em produção | `/api/metrics` (Prometheus) e `/api/jobs` com `MONITORING_TOKEN`; `LOG_FORMAT=json`; `onError()` de `@core/server/monitoring` manda os erros a um serviço |
| Auth (Guard + Provider) | `app/server/auth/` |
| "Esqueci a senha" e confirmar e-mail | `app/server/auth/mail.ts`: escreva o `mailer` e defina `APP_URL`; em dev o link sai no terminal. Funções em `@server/auth/action`: `requestPasswordReset`, `resetPassword`, `requestEmailVerification`, `verifyEmail`, `changeOwnPassword`, `checkPassword`. Cadastro fechado: `AUTH_REGISTRATION=closed`; exemplo em `pages/entrar/` |
| Contas e sessões | na memória, somem ao reiniciar; para guardar, `initAuth({ provider, sessionStore })` em `app/server/index.ts` |
| Configuração do framework | muda pelo `.env` (variáveis no `.env.example`); os campos e os padrões vêm no pacote (`node_modules/fluxstack/config/system/`), e os arquivos de `config/system/` só apontam para lá. Leia com `import { serverConfig } from '@config'` |
| Configuração do projeto | `config/<nome>.config.ts` com `defineConfig` de `@core/config/define`, exportada em `config/index.ts`. Os textos de `/swagger` ficam em `config/system/swagger.config.ts` |
| Framework | pacote `fluxstack`, em `node_modules/fluxstack/`: leia à vontade, não edite (a próxima instalação desfaz). `@core/...` aponta para lá. Para mudar o que ele faz: plugin, opção (`.env`, `initAuth()`, `.with()` dos plugins), `_layout.tsx`/`_error.tsx`; em último caso, `bun patch fluxstack`, que guarda a mudança em `patches/` e vale só para a versão em que foi feita |
| Plugins locais | `plugins/` — registre com `framework.use()` em `app/server/index.ts` (não há auto-discovery) |

`App.tsx`/`main.tsx` (React Router) só valem no modo SPA; com RSC ligado as rotas vêm de `pages/`.

## Servidor e navegador
- Página é server component: lê dados direto (`@server/...`). Hook, evento ou `Live.use()` pedem um arquivo que comece com `'use client'`.
- Client component não importa valor de `app/server/`, `config/` nem de `bun:*`/`node:*`: o build recusa. Use `import type`, props, a API ou uma Server Action. Exceção: Live Components.

## Server Actions
Num teste: `runAction(acao, { user: { email }, args: [...] })`, de `@server/testing` (exemplo em `tests/blog.test.ts`).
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
  static publicActions = ['increment'] as const // só o que está aqui pode ser chamado pelo client
  static updatableFields = [] as const // campos que o client grava ($field, $set, initialState): nenhum
  increment() { this.state.count++ }
}
// client: const counter = Live.use(Counter); counter.$state.count; counter.increment()
```
- Quem entrou no site está em `this.$auth.session` (`id`, `name`, `roles`); proteja com `static auth = { required: true }` ou `{ roles: ['admin'] }`.
  Mudou papel, nome ou senha de alguém? `await accountChanged(userId)` (`@server/auth/live`) atualiza as telas abertas.
- `this.state` sincroniza com o client; `this.$private` nunca sai do server; `this.$auth` é read-only.
- Só métodos listados em `publicActions` podem ser chamados pelo client, e ele só grava os campos de `updatableFields`. Sem a lista, não grava nenhum.
  `static mountFields = ['username'] as const` aceita um campo só no `initialState` do `Live.use`.
- Lista cujos itens têm `id` único: reatribua (`this.state.items = [...this.state.items, item]`) e só o item que mudou vai para o navegador.
- `static stateVersion = 2`: suba o número quando um campo do estado mudar de tipo ou de sentido; as telas abertas recomeçam do `defaultState`.
- `await liveState(Componente)`, de `@server/page`: o primeiro HTML da página traz o estado atual de um componente `singleton`.
- Teste sem navegador: `testLive({ components: [Counter] })`, de `@fluxstack/live-client/testing`, liga um servidor de verdade na memória (`live.connect()`, `client.mount(Counter)`, `await counter.call('increment')`).

## Transporte do Live
- `VITE_LIVE_TRANSPORT` (client), lido em `@core/client/framework/liveTransport.ts`:
  - `sse` (padrão): SSE, e cai para HTTP puro se não conectar. Serve para a maioria dos apps.
  - `websocket`: latência mínima (jogos, cursor ao vivo, muitas actions/s); cai para SSE e depois HTTP.
  - `http`: só long-polling + POST.
- Server: `LIVE_SSE_ENABLED` (`/api/live/sse`) e `LIVE_HTTP_ENABLED` (`/api/live/http`), ambos padrão `true`.
  WebSocket sempre ativo em `/api/live/ws`.

## Segurança (já configurada)
- Nenhum segredo é obrigatório para ligar em produção. Defina `LIVE_STATE_SECRET` (`openssl rand -hex 32`): sem ele, o estado guardado das telas Live abertas se perde a cada deploy.
- `DevAuthProvider` (tokens de demo) nunca é registrado em produção; em dev, `DEV_AUTH_ENABLED=false` desliga.
- CSRF (double-submit) via `@fluxstack/plugin-csrf-protection`. Atrás de um proxy seu, com HTTPS, use `TRUST_PROXY=true`.

## Atualizar o FluxStack
- **Correção** (só muda o terceiro número): `bun update fluxstack`. Nenhum arquivo do projeto muda, além do `package.json` e do `bun.lock`.
- **Versão nova** (muda o segundo número): ela pode mudar também o modelo (`app/`, `config/`, `vite.config.ts`), e quem junta isso ao seu código é o `upgrade`. Com tudo commitado:
```bash
bun run cli upgrade --dry-run    # mostra o que mudaria; não escreve nada
bun run cli upgrade              # atualiza num branch novo e roda tipos, testes e build
```
- `"fluxstack": { "template" }` no `package.json` é a versão desse modelo: não mude à mão. Se ela e a do pacote não combinam, `dev` e `build` param e dizem o comando.
- Conflito: resolva, `git add` e rode o `--continue` que ele mostra.
- O `.env` não muda: leia as variáveis novas e as mudanças que pedem atenção, que ele lista.
- `dev` e `build` avisam, uma vez por dia, de falha de segurança conhecida nas dependências. Só nome e versão do que veio do npm público saem da máquina; `SECURITY_CHECK=false` desliga.

## Documentação
- Tutorial, do zero ao deploy: https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/guides/tutorial.md
- Guias por assunto (páginas, cache, Server Actions, banco, tarefas, publicação): https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/INDEX.md
- Live Components (API completa, transportes, auth): https://github.com/FluxStackCore/fluxstack-live/tree/main/specs
- Framework FluxStack (backend, RSC, plugins): https://github.com/FluxStackCore/FluxStack/blob/main/specs/README.md
