---
titulo: Real time
descricao: Live Components in practice: a counter, a clock that ticks on the server and form fields.
---

A Live Component has two halves: a class in `app/server/live/`, with the state and the actions, and a screen in `app/client/src/live/`, which uses it. To start with both already in place:

```bash sozinho
bun run make:live Scoreboard
```

## State and actions

```ts app/server/live/LiveClickCounter.ts
import { LiveComponent } from '@core/types/types'

export class LiveClickCounter extends LiveComponent<typeof LiveClickCounter.defaultState> {
  static componentName = 'LiveClickCounter'
  static publicActions = ['add', 'reset'] as const
  static updatableFields = [] as const
  static defaultState = { total: 0 }

  add() {
    this.state.total++
  }

  reset() {
    this.state.total = 0
  }
}
```

```tsx app/client/src/live/ClickCounter.tsx
'use client'
import { Live } from '@/core/client'
import { LiveClickCounter } from '@server/live/LiveClickCounter'

export function ClickCounter() {
  const counter = Live.use(LiveClickCounter)
  return (
    <div className="flex gap-3 p-4">
      <button disabled={!counter.$ready} onClick={() => void counter.add()} className="button">
        Add: {counter.$state.total}
      </button>
      <button disabled={!counter.$ready} onClick={() => void counter.reset()} className="button-light">
        Reset
      </button>
    </div>
  )
}
```

[demo:contador]

This counter is **yours alone**. Add a few times, wait a moment and reload the page: it picks up where it stopped. The browser keeps the last state, signed by the server about one second after the change.

Keep the buttons disabled while `$ready` is `false`. An action called before the component exists on the server is refused.

## For one, for a group or for everyone

| You want | Use |
| --- | --- |
| One state per visitor | Nothing: it is the default |
| A single state, for everyone | `static singleton = true`, as on the [home page](/) |
| One state per conversation, match or document | A [room](/docs/guias/salas) |

## Lists

Give each item an `id`, and replace the whole list, as always:

```ts app/server/live/LiveNotes.ts
import { LiveComponent } from '@core/types/types'

interface Note {
  id: string
  text: string
}

export class LiveNotes extends LiveComponent<typeof LiveNotes.defaultState> {
  static componentName = 'LiveNotes'
  static publicActions = ['save', 'remove'] as const
  static updatableFields = [] as const
  static defaultState = { notes: [] as Note[] }

  save({ text }: { text: string }) {
    const note = { id: crypto.randomUUID(), text: String(text).slice(0, 200) }
    this.state.notes = [...this.state.notes, note].slice(-100) // only the new note travels
  }

  remove({ id }: { id: string }) {
    this.state.notes = this.state.notes.filter((note) => note.id !== id) // only the id travels
  }
}
```

The framework compares the two lists and sends only the difference. With a thousand messages, adding one costs about 200 bytes, instead of 94 KB. On the screen, the items that did not change are still the same objects.

Some lists are still sent whole, as before: one whose items have no `id`, one that is **inside** an object (`state.board.cards`), one in the state of a room, and one where more than half changed.

`push` tells nobody: the assignment does.

## The server starts conversations too

Nothing stops the class from changing the state on its own: because of a clock, a webhook or another component.

```ts app/server/live/LiveClock.ts
import { LiveComponent } from '@core/types/types'

export class LiveClock extends LiveComponent<typeof LiveClock.defaultState> {
  static componentName = 'LiveClock'
  static publicActions = [] as const
  static updatableFields = [] as const
  static defaultState = { time: '--:--:--' }

  private clock?: ReturnType<typeof setInterval>

  protected override onMount() {
    this.tick()
    this.clock = setInterval(() => this.tick(), 1000)
  }

  protected override onDestroy() {
    clearInterval(this.clock)
  }

  private tick() {
    this.state.time = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Sao_Paulo' })
  }
}
```

[demo:relogio]

`onMount` runs when the component is ready, and can be `async`. Whatever you start in it, stop in `onDestroy`.

## Form fields

`$field` ties a field to the state. The text goes to the server when the person leaves the field, and the server can correct it:

```ts app/server/live/LiveProfileForm.ts
import { LiveComponent } from '@core/types/types'

export class LiveProfileForm extends LiveComponent<typeof LiveProfileForm.defaultState> {
  static componentName = 'LiveProfileForm'
  static publicActions = [] as const
  static updatableFields = ['name'] as const // $field only writes what is listed here
  static defaultState = { name: '' }

  protected override onStateChange({ name }: Partial<typeof LiveProfileForm.defaultState>) {
    const clean = name?.trim().replace(/\s+/g, ' ').slice(0, 40)
    if (clean !== undefined && clean !== name) this.state.name = clean
  }
}
```

```tsx app/client/src/live/ProfileForm.tsx
'use client'
import { Live } from '@/core/client'
import { LiveProfileForm } from '@server/live/LiveProfileForm'

export function ProfileForm() {
  const profile = Live.use(LiveProfileForm)
  return (
    <label>
      Name <input {...profile.$field('name', { syncOn: 'blur' })} />
    </label>
  )
}
```

[demo:ficha]

Type with extra spaces and leave the field: the server is what cleans it up. To send while the person types, use `{ syncOn: 'change', debounce: 300 }`.

> [!ATENCAO]
> Without the field in `updatableFields`, the typed text **does not reach the server**. No type check catches it. In development, the screen and the terminal show the line to write. It is the change that most affects people [coming from 1.25 or earlier](/docs/guias/atualizar#quem-vem-da-1-25-ou-de-antes).

## Errors

Throw `LiveError` for what is expected. The code and the text reach the screen:

```ts app/server/live/LiveStore.ts
import { LiveComponent, LiveError } from '@fluxstack/live'

export class LiveStore extends LiveComponent<typeof LiveStore.defaultState> {
  static componentName = 'LiveStore'
  static publicActions = ['buy'] as const
  static updatableFields = [] as const
  static defaultState = { stock: 1 }

  buy() {
    if (this.state.stock === 0) throw new LiveError('OUT_OF_STOCK', 'Product sold out')
    this.state.stock--
  }
}
```

```tsx app/client/src/live/Store.tsx
'use client'
import { useState } from 'react'
import { isLiveError } from '@fluxstack/live-react'
import { Live } from '@/core/client'
import { LiveStore } from '@server/live/LiveStore'

export function Store() {
  const store = Live.use(LiveStore)
  const [notice, setNotice] = useState('')

  async function buy() {
    try {
      await store.buy()
    } catch (error) {
      setNotice(isLiveError(error, 'OUT_OF_STOCK') ? 'Sold out!' : 'Try again.')
    }
  }

  return (
    <button disabled={!store.$ready} onClick={() => void buy()}>
      Buy ({store.$state.stock}) {notice}
    </button>
  )
}
```

An ordinary `Error` is treated as a failure: it goes to the server log.

## Where to put it in the page

Wrap it in `<LivePage>`, which opens the connection:

```tsx app/client/src/pages/live.tsx
import { LivePage } from '../framework/LivePage'
import { ClickCounter } from '../live/ClickCounter'
import { ProfileForm } from '../live/ProfileForm'
import { Store } from '../live/Store'

export const title = 'Live'

export default function LiveDemo() {
  return (
    <LivePage title="Live">
      <ClickCounter />
      <ProfileForm />
      <Store />
    </LivePage>
  )
}
```

The HTML already goes out with the initial state, so the screen does not start empty. There is a single connection, and it stays open between pages. People who never visit a page with Live do not download the client.

## The current value, already in the first HTML

The initial state is `defaultState`: whoever opens the page sees `0` and, a moment later, `42`. To have the `42` already in the HTML:

- **Is the value in the database?** Read it in the page and pass it in `initialState`, with the field in `mountFields`. That is what the [tutorial](/docs/tutorial/5-tempo-real) does.
- **Does it only exist in the memory of a `singleton`?** `await liveState(YourClass)`, from `@server/page`, reads the current state. There is only something to read while someone is connected.

## Respond before the server does

To show the result of the click right away, use React's own `useOptimistic` on top of `Live.use`. If the server refuses, the screen goes back on its own. The [recipe](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/live-components.md#optimistic-updates) is in the repository.
