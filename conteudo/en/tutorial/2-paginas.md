---
titulo: 2. Pages
descricao: One file per address, addresses with a variable part and a screen for what does not exist.
---

A page is a file in `app/client/src/pages/` that exports a component. The name of the file is the address.

## The list of events

For now, the events are written by hand. Create a file for them on the server:

```ts app/server/events.ts
export interface Event {
  id: number
  title: string
  owner: string
}

const EVENTS: Event[] = [
  { id: 1, title: 'Monday class', owner: 'Ana' },
  { id: 2, title: 'Opening talk', owner: 'Ben' },
]

export const listEvents = () => EVENTS

export const findEvent = (id: number) => EVENTS.find((event) => event.id === id)
```

And show the list on the home page:

```tsx app/client/src/pages/index.tsx
import { listEvents } from '@server/events'
import { RscLink } from '../framework/RscLink'

export const title = 'Audience'
export const nav = 'Home'
export const description = 'Live questions for classes and talks.'

export default async function Home() {
  const events = await listEvents()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Audience</h1>
      <p className="mt-2 text-gray-400">Live questions for classes and talks.</p>
      <ul className="mt-6 space-y-3">
        {events.map(({ id, title, owner }) => (
          <li key={id}>
            <RscLink
              href={`/events/${id}`}
              className="block rounded-lg border border-white/10 px-4 py-3 text-white hover:bg-white/10"
            >
              {title} <span className="text-gray-400">with {owner}</span>
            </RscLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

Notice that the page calls `listEvents()` directly. It is a **server component**: it runs on the server, and the browser receives only the finished HTML. That is why it can be `async` and read whatever it wants, with no route and no `fetch`.

`RscLink` changes pages without reloading.

## An address for each event

Square brackets in the file name are the part that varies. `events/[id].tsx` answers `/events/1`, `/events/2` and so on:

```tsx app/client/src/pages/events/[id].tsx
import { findEvent } from '@server/events'
import { notFound } from '../../framework/control-flow'
import type { PageProps, RouteParams } from '../../framework/routes'

type Params = RouteParams<'events/[id]'>

export const title = async ({ id }: Params) => (await findEvent(Number(id)))?.title ?? 'Event'

export default async function EventPage({ params }: PageProps<'events/[id]'>) {
  const event = await findEvent(Number(params.id))
  if (!event) notFound()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">{event.title}</h1>
      <p className="mt-2 text-gray-400">with {event.owner}</p>
    </div>
  )
}
```

`PageProps<'events/[id]'>` tells TypeScript that `params.id` exists. Misspell the name and it warns you.

## When it does not exist

`notFound()` answers 404 and shows the nearest `_not-found.tsx`. Files that start with `_` are special screens, not addresses:

```tsx app/client/src/pages/_not-found.tsx
import { RscLink } from '../framework/RscLink'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">We could not find this page</h1>
      <RscLink href="/" className="mt-4 inline-block text-gray-300 underline">
        See the events
      </RscLink>
    </div>
  )
}
```

## Check it

- The home page lists two events, and each one opens its own page.
- `/events/99` shows "We could not find this page".

Want more? The [Pages and routes](/docs/guias/paginas) guide covers layouts, loading screens and groups.
