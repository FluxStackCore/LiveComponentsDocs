---
titulo: Request rules
descricao: A single place to redirect, send people to the sign-in page and set headers.
---

An old address that moved, an area only for people who are signed in, a header on every response: write the rule once, and it applies to the first visit, to navigation through links, to forms and to the API.

## Write the rule

```ts app/server/proxy.ts
import { defineProxy } from '@core/server/proxy'
import { currentUser } from '@server/page'

export const proxy = defineProxy(async ({ path, redirect, next }) => {
  if (path === '/old-blog') return redirect('/blog', 308)
  if (path.startsWith('/dashboard') && !(await currentUser())) return redirect('/entrar')
  return next({ headers: { 'X-Frame-Options': 'DENY' } })
})
```

`/entrar` is the sign-in page that comes with the project. Now plug the rule in:

```ts app/server/index.ts mudar
+import { proxy } from './proxy'
 import { FluxStackFramework, staticFilesPlugin } from '@core/server'
...
   .use(staticFilesPlugin)
+  .use(proxy)
```

It is optional: without the file, nothing changes. In Next.js, this would be `middleware.ts`, which is now called `proxy.ts` there.

## This is not the permission check

> [!ATENCAO]
> The rule sends people who are not signed in to the sign-in page, and that is all. **Who may see or do what is checked in the page, in the action, in the route and in the Live Component.**

The reason: a Server Action is accepted at **any** page address. Someone who cannot open `/dashboard` sends the dashboard's action to `/`, and the rule never sees it. The same goes for real time: its requests go to `/api/live`.

| What | Where to check |
| --- | --- |
| Page | `cache = false` and `currentUser()` |
| Server Action | `currentUser()` inside it |
| API route | `.use(auth())` |
| Live Component | `static auth` and `static actionAuth` |

The [Sign-in and permissions](/docs/guias/login) guide shows each one.

## What the rule receives

| Field | What it is |
| --- | --- |
| `path` | The address, already cleaned: `/dashboard/`, `/pt-BR/dashboard` and `/%64ashboard` all arrive as `/dashboard` |
| `lang` | The language, on a site with several |
| `method` | `GET`, `POST`... |
| `searchParams` | The query string |
| `redirect(url, status?)` | Sends to another address: 307, or 303 if the request writes |
| `next({ headers? })` | Carries on to the page or the route |

It can also return a `Response`, which is sent instead of the page: `return new Response('Back soon', { status: 503 })`.

`currentUser()` and `pageRequest()`, from `@server/page`, work here. If the rule throws, or forgets the `return`, the request is refused with a 500: nobody gets through by mistake.

## Things to watch

- **It runs on every request.** Look up the user only at the addresses that need it, as in the example: first the `path`, then the `await`.
- **A rule for the whole site** also catches `/api/health`, `/api/ready` and `/api/live`. Leave them out.
- **Uploaded files** (`/api/uploads/`) go through it. This is where to protect the ones that are not for everyone.
- **The site's JavaScript and CSS** (`/assets/`) do not go through it.
- **In an SPA project**, changing screens makes no request: the rule only applies to the first visit and to the API.
