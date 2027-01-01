---
titulo: Regras de pedido
descricao: Um lugar só para redirecionar, levar ao login quem não entrou e pôr cabeçalhos.
---

Endereço antigo que mudou, área só para quem entrou, um cabeçalho em todas as respostas: escreva a regra uma vez, e ela vale na primeira visita, na navegação pelos links, nos formulários e na API.

## Escrever a regra

```ts app/server/proxy.ts
import { defineProxy } from '@core/server/proxy'
import { currentUser } from '@server/page'

export const proxy = defineProxy(async ({ path, redirect, next }) => {
  if (path === '/blog-antigo') return redirect('/blog', 308)
  if (path.startsWith('/painel') && !(await currentUser())) return redirect('/entrar')
  return next({ headers: { 'X-Frame-Options': 'DENY' } })
})
```

E ligue-a:

```ts app/server/index.ts mudar
+import { proxy } from './proxy'
 import { FluxStackFramework, staticFilesPlugin } from '@core/server'
...
   .use(staticFilesPlugin)
+  .use(proxy)
```

É opcional: sem o arquivo, nada muda. No Next.js, seria o `middleware.ts`, que lá passou a se chamar `proxy.ts`.

## Isto não é a permissão

> [!ATENCAO]
> A regra leva ao login quem não entrou, e só. **Quem pode ver ou fazer o quê se confere na página, na ação, na rota e no Live Component.**

O motivo: uma Server Action é aceita em **qualquer** endereço de página. Quem não pode abrir `/painel` manda a ação do painel para `/`, e a regra não a vê. O tempo real também não: o pedido dele vai para `/api/live`.

| O quê | Onde conferir |
| --- | --- |
| Página | `cache = false` e `currentUser()` |
| Server Action | `currentUser()` dentro dela |
| Rota da API | `.use(auth())` |
| Live Component | `static auth` e `static actionAuth` |

O guia [Login e permissões](/docs/guias/login) mostra cada um.

## O que a regra recebe

| Campo | O que é |
| --- | --- |
| `path` | O endereço já limpo: `/painel/`, `/en/painel` e `/%70ainel` chegam todos como `/painel` |
| `lang` | O idioma, num site com vários |
| `method` | `GET`, `POST`... |
| `searchParams` | A busca do endereço |
| `redirect(url, status?)` | Leva a outro endereço: 307, ou 303 se o pedido grava |
| `next({ headers? })` | Segue para a página ou a rota |

Ela também pode devolver uma `Response`, que vai no lugar da página: `return new Response('Voltamos já', { status: 503 })`.

`currentUser()` e `pageRequest()`, de `@server/page`, funcionam aqui. Se a regra der erro, ou esquecer o `return`, o pedido é recusado com 500: ninguém passa por engano.

## Cuidados

- **Ela roda em todo pedido.** Só consulte o login nos endereços que precisam, como no exemplo: primeiro o `path`, depois o `await`.
- **Uma regra para o site inteiro** pega também `/api/health`, `/api/ready` e `/api/live`. Deixe-os de fora.
- **Os arquivos enviados** (`/api/uploads/`) passam por ela. É onde proteger os que não são de todos.
- **O JavaScript e o CSS do site** (`/assets/`) não passam.
- **Num projeto SPA**, trocar de tela não gera pedido: a regra só vale na primeira visita e na API.
