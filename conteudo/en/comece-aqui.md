---
titulo: Start here
descricao: In five minutes, a running project and a poll that changes on everyone's screen. Then, the road to a live site.
---

FluxStack takes you from `create` to a live site with login, database and real time already in place. These docs are for version **1.27.0**, in which the framework is no longer copied into your project: it is a package now, and a fix arrives with `bun update fluxstack`. See [what else changed](/docs/novidades).

All you need is [Bun](https://bun.sh/docs/installation) 1.2 or newer.

## 1. Create the project

```bash
bunx create-fluxstack my-app
cd my-app
bun run dev
```

If the terminal asks how to render pages, choose **SSR**, the default.

The project holds only what is yours: pages, routes and settings. Open `http://localhost:3000`. It is a sample app with counters, chat, forms, login and a blog. Rather start without them? Add `--empty`. The API is documented at `http://localhost:3000/swagger`.

## 2. Create a page

Each file in `app/client/src/pages/` is an address. Create this one:

```tsx app/client/src/pages/hello.tsx
export const title = 'Hello'

export default function Hello() {
  return <h1 className="p-10 text-3xl text-white">Rendered on the server at {new Date().toLocaleTimeString('en')}</h1>
}
```

Open `/hello`. It is already in the menu. The page runs on the server and arrives ready: none of your JavaScript went to the browser.

## 3. A live poll

Coffee or tea? Everyone votes, and everyone sees the numbers move. It takes three files.

**The server holds the state.** Changing a field is enough to update the screens:

```ts app/server/live/LivePoll.ts
import { LiveComponent } from '@core/types/types'

export class LivePoll extends LiveComponent<typeof LivePoll.defaultState> {
  static componentName = 'LivePoll'
  static singleton = true // one, shared by everyone
  static publicActions = ['vote'] as const // all a browser may call
  static updatableFields = [] as const // no field can be written from outside
  static defaultState = { coffee: 0, tea: 0 }

  vote({ option }: { option: 'coffee' | 'tea' }) {
    if (option === 'coffee') this.state.coffee++
    else this.state.tea++
  }
}
```

**The screen uses the class like a hook:**

```tsx app/client/src/live/Poll.tsx
'use client'
import { Live } from '@/core/client'
import { LivePoll } from '@server/live/LivePoll'

export function Poll() {
  const poll = Live.use(LivePoll)
  const { coffee, tea } = poll.$state
  return (
    <div className="flex gap-3">
      <button className="btn-theme" disabled={!poll.$ready} onClick={() => poll.vote({ option: 'coffee' })}>
        Coffee: {coffee}
      </button>
      <button className="btn-theme" disabled={!poll.$ready} onClick={() => poll.vote({ option: 'tea' })}>
        Tea: {tea}
      </button>
    </div>
  )
}
```

**And the page puts them together:**

```tsx app/client/src/pages/poll.tsx
import { LivePage } from '../framework/LivePage'
import { Poll } from '../live/Poll'

export const title = 'Poll'

export default function PollPage() {
  return (
    <LivePage title="Coffee or tea?">
      <Poll />
    </LivePage>
  )
}
```

The server picks up the new class by itself. Open `/poll` in two windows and vote.

> [!NOTA]
> This poll lives in memory and starts over when the last person leaves. To keep the votes, save them to the [database](/docs/guias/banco) inside the action.

## 4. From project to live site

For a real site, create the project with a database:

```bash sozinho
bunx create-fluxstack my-site --db sqlite
```

There is nothing to install, and it already comes with:

- **Complete accounts:** sign in, sign up, [forgot password](/docs/guias/contas), e-mail confirmation and password change, screens included.
- **A database with migrations:** each change is a [`.sql` file](/docs/guias/banco), applied when the server starts. There is a [Postgres](/docs/guias/postgres) version too.
- **A `Dockerfile`:** to deploy [straight from Git](/docs/guias/publicar), on your own server or on a platform.

On your machine, the production image takes two commands:

```bash sozinho
docker build -t my-site .
docker run -p 3000:3000 -v data:/app/data -v uploads:/app/uploads my-site
```

## What happened

- **You wrote no route, no `fetch` and no connection code.** Calling `vote` in the browser runs the method on the server.
- **Only the field that changed travels.** A vote for coffee sends the new `coffee`, not the whole state.
- **The types are the ones in the class.** Write `votee` in the button and TypeScript complains.
- **The body of the methods never leaves the server.** The browser gets only the name, the initial state and the list of actions.

## Next step

- Want to learn by building? The [tutorial](/docs/tutorial/1-projeto) makes a complete app.
- Want to understand first? Read [How it works](/docs/como-funciona).
- Coming from Next.js? See [what changes](/docs/vindo-do-next).
- Already have a FluxStack project? [Update it](/docs/guias/atualizar#da-1-26-para-a-1-27).
