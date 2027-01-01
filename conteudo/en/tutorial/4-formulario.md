---
titulo: 4. Login and form
descricao: Anyone signed in creates an event, with a Server Action.
---

Login comes ready at `/entrar` (sign in), and the details of the signed-in person are at `/conta` (account). It uses **Server Actions**: server functions that a form calls directly, without creating a route.

## Save the event

Add `createEvent`, and cache the list:

```ts app/server/events.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Event {
  id: number
  title: string
  owner: string
  ownerId: number
}

const EVENT = `SELECT events.id, title, users.name AS owner, owner_id AS ownerId
  FROM events JOIN users ON users.id = owner_id`

export const listEvents = cached(
  async () => db().query<Event, []>(`${EVENT} ORDER BY events.id DESC LIMIT 50`).all(),
  { key: 'events', tags: ['events'] },
)

export const findEvent = (id: number) => db().query<Event, [number]>(`${EVENT} WHERE events.id = ?`).get(id)

export async function createEvent(title: string, ownerId: number): Promise<number> {
  const { lastInsertRowid } = db().query('INSERT INTO events (title, owner_id) VALUES (?, ?)').run(title, ownerId)
  await revalidateTag('events')
  return Number(lastInsertRowid)
}
```

`cached` keeps the result, and the page that used it, until someone calls `revalidateTag('events')`. That is why creating an event already updates the home page for everyone.

## The action

```ts app/client/src/pages/new/actions.ts
'use server'
import { parseInput, t } from '@server/action'
import { currentUser } from '@server/auth/action'
import { createEvent } from '@server/events'
import { redirect } from '../../framework/control-flow'

export interface State {
  error?: string
}

const NewEvent = t.Object({
  title: t.String({ pattern: '\\S', maxLength: 80, error: 'Write a title of up to 80 characters.' }),
})

export async function create(_state: State, form: FormData): Promise<State> {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const input = parseInput(NewEvent, form)
  if (!input.ok) return { error: input.errors.title ?? 'Invalid data.' }
  const id = await createEvent(input.data.title.trim(), Number(user.getAuthId()))
  redirect(`/events/${id}`)
}
```

> [!ATENCAO]
> A Server Action is a public address: anyone can call it, with any value. That is why the login check and the validation live **inside** it, and not only on the screen.

## The form

The form screen shows errors and disables the button while sending. That happens in the browser, so the file starts with `'use client'`:

```tsx app/client/src/pages/new/Form.tsx
'use client'
import { useActionState } from 'react'
import { create } from './actions'

export function Form() {
  const [state, action, pending] = useActionState(create, {})
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <input name="title" aria-label="Title" placeholder="E.g. Monday class" className="input-theme" />
      {state.error && (
        <p role="alert" className="text-red-400">
          {state.error}
        </p>
      )}
      <button disabled={pending} className="btn-theme self-start">
        Create event
      </button>
    </form>
  )
}
```

`Form.tsx` starts with a capital letter, so it does not become an address.

## The page

```tsx app/client/src/pages/new/index.tsx
import { currentUser } from '@server/page'
import { redirect } from '../../framework/control-flow'
import { Form } from './Form'

export const title = 'New event'
export const cache = false

export default async function NewEvent() {
  if (!(await currentUser())) redirect('/entrar')
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">New event</h1>
      <Form />
    </div>
  )
}
```

Pages are cached and the same for everyone. `export const cache = false` changes that: the page is rendered for each person, and only then can it call `currentUser()`.

## Check it

- `/new` without being signed in takes you to `/entrar`. Create an account and come back.
- Sending it empty shows "Write a title of up to 80 characters."
- Create an event: you land on its page, and it shows up on the home page.
