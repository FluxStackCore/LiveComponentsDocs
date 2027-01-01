---
titulo: How it works
descricao: The four parts of FluxStack, where each piece of code runs and what travels between server and browser.
---

A FluxStack project is **one process** that serves three things on the same port: pages, API and real time. Because they live together, they share the types, the login and the database, with no service calling another over the network.

| Part | Who does it | Where you write |
| --- | --- | --- |
| Pages | React 19, with Server Components | `app/client/src/pages/` |
| API | Elysia | `app/server/routes/` |
| Real time | Live Components | `app/server/live/` |
| Everything running | Bun, with Vite in development | `app/server/index.ts` |

## Where each piece of code runs

A page is a **server component**: it runs on the server and sends HTML. It can read the database directly. It cannot have `useState` or `onClick`.

A file that starts with `'use client'` runs on the server, for the first HTML, **and** in the browser. That is where state, events and `Live.use` go.

The common path is for the page to fetch the data and pass it to an interactive piece:

```tsx app/client/src/pages/inventory/index.tsx
import { Search } from './Search'

export const title = 'Inventory'

const readProducts = async () => ['Notebook', 'Pen', 'Pencil'] // in your app, from the database

export default async function Inventory() {
  return <Search products={await readProducts()} />
}
```

```tsx app/client/src/pages/inventory/Search.tsx
'use client'
import { useState } from 'react'

export function Search({ products }: { products: string[] }) {
  const [text, setText] = useState('')
  return (
    <div className="p-10 text-white">
      <input aria-label="Search" className="input-theme" value={text} onChange={(e) => setText(e.target.value)} />
      <ul>
        {products
          .filter((name) => name.toLowerCase().includes(text.toLowerCase()))
          .map((name) => (
            <li key={name}>{name}</li>
          ))}
      </ul>
    </div>
  )
}
```

If a `'use client'` screen tries to import server code, with its secrets, **the build stops** and says which file it was. The real-time classes are the exception: the browser receives only a summary of them, without the methods.

## The HTML is the same for everyone

In production, the rendered page is cached and served to everyone. That is what makes it fast, and it brings a rule: **the name of the signed-in person cannot be in it**. There are three ways:

- Only one piece belongs to the person, and it matters? Mark it with [`personal`](/docs/guias/parte-pessoal): the page comes from the cache, and the server renders only that piece.
- Is it just the name in the menu? Fetch it in the browser, with `useSessionUser()`.
- Does the whole page belong to the person? Declare `export const cache = false`, and it is rendered for each one.

If you forget and call `currentUser()` on an ordinary page, it throws an error. That is on purpose: better an error for you than someone's name on another person's screen.

## What travels over the connection

When a screen with `Live.use` opens:

1. The browser opens the connection and asks to mount the component.
2. The server checks the login, creates the instance of the class, runs `onMount()` and sends the state.
3. You call an action. The server checks that it is in `publicActions`, runs the method and answers.
4. Each field that changed goes to every screen of that component. What did not change does not. In a [list](/docs/guias/tempo-real#listas), only the item that changed goes.
5. If the network drops, the browser tries again by itself and returns to the last state, which it kept signed by the server.

Measure the round trip of an empty call, from your browser to this site:

[demo:latencia]

The connection uses **SSE** (the server sends through a response that never ends, and the browser answers with ordinary requests). If a network blocks that, it falls back to HTTP. For games and cursors, `VITE_LIVE_TRANSPORT=websocket` uses WebSocket.

## Three kinds of state

| In the component | The browser |
| --- | --- |
| `this.state` | Reads it. Only writes the fields listed in `updatableFields` |
| `this.$private` | Never sees it. Good for keys and internal ids |
| `this.$auth` | Sees who is signed in, but cannot change it |

> [!ATENCAO]
> Without `updatableFields`, the browser **writes no field at all**: only actions change the state. Up to 1.25, without the list, it could write all of them. Always declare it, even empty: `static updatableFields = [] as const`.
