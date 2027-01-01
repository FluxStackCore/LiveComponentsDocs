---
titulo: Coming from Next.js
descricao: What does not exist here, what changes its name, how to migrate and when to stay on Next.js.
---

If you use the App Router, you already know most of it: Server Components, Server Actions, `revalidateTag`, one file per address. What changes is the real time, which comes with it, and the server, which is a single one and is yours.

## The difference that catches most people

**Here the page is the same for everyone and stays cached**, for 60 seconds or until a `revalidateTag`.

In Next.js, reading a cookie makes the page dynamic without telling you. Here you are the one who says so: login, cookie or `?search=` need `export const cache = false`. Without that line, `currentUser()` and `pageRequest()` throw an error, instead of caching the page with someone's name on it.

## What does not exist here

Check before you migrate:

| In Next.js | Here |
| --- | --- |
| Node.js, Edge, serverless hosting | Only Bun, on a server that stays on |
| Several instances behind a load balancer | What is supported is [one server](/docs/limites) |
| Parallel and intercepted routes | None. A modal is a client component |
| Image converted at request time | Only in the build, and only the ones in the repository |
| `opengraph-image.tsx` | None. Point to a file |
| Libraries that import `next/*` | Do not run |

## What changes its name

| Next.js | FluxStack |
| --- | --- |
| `app/product/[id]/page.tsx` | `pages/product/[id].tsx` |
| `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` | `_layout.tsx`, `_loading.tsx`, `_error.tsx`, `_not-found.tsx` |
| `<html>` and `<body>` in the root layout | `export const document`, in `pages/_layout.tsx` |
| `app/(store)/`, `[...rest]` | The same, in `pages/` |
| `params` is a Promise | `params` is already there: `params.id` |
| `<Link href>` | `<RscLink href>` |
| `useRouter().push('/x')`, `.refresh()` | `navigate('/x')` and `refresh()`, from `framework/navigation` |
| `usePathname()`, `useParams()`, `useSearchParams()` | The same names, from `framework/address` |
| `generateStaticParams()` | `export const staticParams` |
| `generateMetadata()` | `export const metadata`, fixed or a function |
| `export const revalidate = 60` | `export const cache = { revalidate: 60 }` |
| `export const dynamic = 'force-dynamic'` | `export const cache = false` |
| `'use cache'` and `cacheTag('x')` | `cached(fn, { key, tags })` |
| `revalidateTag`, `revalidatePath`, `redirect`, `notFound`, `after` | The same names |
| Partial Prerendering | [`personal()`](/docs/guias/parte-pessoal) |
| `cookies()`, `headers()` on the page | `pageRequest()`, with `cache = false` |
| `cookies()` in the action | `actionRequest()` |
| `route.ts` | An Elysia route in `app/server/routes/` |
| `proxy.ts` (formerly `middleware.ts`) | [`defineProxy()`](/docs/guias/regras-de-pedido), in `app/server/proxy.ts` |
| `next/image`, `next/script` | `<Image>` and `<Script>`, from `framework/` |
| `typedRoutes` | Already on |
| `NEXT_PUBLIC_` | `VITE_` |
| `npm install next@latest` | `bun update fluxstack` for a fix. For a new version, [one command](/docs/guias/atualizar) that also brings what changed in the template files |

## What already comes with it

| Here | In Next.js it would be |
| --- | --- |
| Real time, with the site login working in it | Another service |
| Job queue and schedules | Another service, or the platform's cron |
| Login, session, "forgot password" | A library |
| Database with migrations | An ORM and a separate database |
| API with a typed client and `/swagger` | `fetch` with handwritten types, or tRPC |

Real time is the reason to choose FluxStack. Without it, the switch is rarely worth it.

## Migrate, step by step

1. Create the project with `bunx create-fluxstack store --db sqlite --empty` and move `lib/` to `app/server/`.
2. Replace each `'use cache'` with [`cached`](/docs/guias/dados-e-cache).
3. Copy the pages to `app/client/src/pages/`, with the new name. Remove the `await` from `params` and replace the imports of `next/link` and `next/navigation`.
4. In the ones that read a cookie, login or search, set `cache = false` and use `pageRequest()` and `currentUser()`.
5. Rename the layouts with `_` in front. The root one, `pages/_layout.tsx`, already exists: move the header and the footer to it, without `<html>` or `<body>`.
6. Copy the `'use server'` files. Validate with [`parseInput`](/docs/guias/formularios), and check the session with `currentUser()`.
7. Each `route.ts` becomes a [route with a schema](/docs/guias/api).
8. The redirects from `proxy.ts` go to [`defineProxy`](/docs/guias/regras-de-pedido). Page protection goes inside the page.
9. Each `process.env.X` becomes a field in [`config/`](/docs/referencia/configuracao).
10. Run `bun run build`. It checks the types and the links, renders the pages and says which one failed.

With `--empty`, the `/entrar` (sign in) screen does not come. Do you need it? Create the project without that option and [remove the examples](/docs/tutorial/1-projeto#tirar-os-exemplos).

The same catalog written both ways, side by side, is in the [repository guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/guides/vindo-do-next.md).

## Measured performance

The same app was built in both and measured on December 30, 2026, before 1.26, with FluxStack 1.25 in development and Next.js 16.5.3. **Read with care:** it was on a single machine, running Windows, with client and server on `localhost`, and the project itself did the measuring. The comparison was not repeated with 1.26 or 1.27. Take it as an order of magnitude. Measure with your own app.

| Measure | FluxStack (Bun) | Next.js (Node.js) | Next.js (Bun) |
| --- | --- | --- | --- |
| Cached page, requests per second | 7774 | 1168 | 1769 |
| Page with a 20 ms wait, no cache | 560 | 182 | 301 |
| API JSON, requests per second | 10378 | 1228 | 2414 |
| JavaScript on the first visit | 77 KB | 148 KB | 148 KB |

In navigation on a slow network, Next.js did better in that measurement, because it fetched the visible links ahead of time. FluxStack started doing that later.

## Stay on Next.js if

- the site is a large store or lives on content, with nothing live;
- you need several replicas, in several regions;
- your hosting only runs Node.js;
- the team wants the best-known path, with a large community.
