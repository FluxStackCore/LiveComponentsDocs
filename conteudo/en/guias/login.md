---
titulo: Sign-in and permissions
descricao: Who signed in, what they may do, and how that applies to pages, the API and real time.
---

The project already comes with accounts: sign up, sign in and sign out, on the `/entrar` page (Portuguese for "sign in") and on the `/api/auth` routes. Repeated password attempts are blocked. Recovering access, confirming the e-mail and closing sign-up are in [Complete accounts](/docs/guias/contas).

By default, accounts live in memory and are gone after a restart. To keep them, create the project with [`--db sqlite` or `--db postgres`](/docs/guias/banco).

## Know who signed in

| Where | How |
| --- | --- |
| Server Action | `await currentUser()`, from `@server/auth/action` |
| Page with `cache = false`, or a [personal part](/docs/guias/parte-pessoal) | `await currentUser()`, from `@server/page` |
| API route | `.use(auth())`, from `@server/auth`, and then `user` |
| Live Component | `this.$auth.session` |
| Screen in the browser | `useSessionUser()`, from `hooks/useSessionUser` |

Whoever signs in to the site **is already signed in to real time**. Signing out, in any tab, takes effect right away in all of them.

## Only for signed-in people, or only for one role

In a Live Component, declare it in the class:

```ts app/server/live/LiveNoticeBoard.ts
import { LiveComponent } from '@core/types/types'

export class LiveNoticeBoard extends LiveComponent<typeof LiveNoticeBoard.defaultState> {
  static componentName = 'LiveNoticeBoard'
  static singleton = true
  static publicActions = ['post', 'deleteAll'] as const
  static updatableFields = [] as const
  static defaultState = { notices: [] as string[] }

  static auth = { required: true } // to open the component
  static actionAuth = { deleteAll: { roles: ['admin'] } } // for this action

  post({ text }: { text: string }) {
    const clean = String(text).trim().slice(0, 200)
    if (clean) this.state.notices = [...this.state.notices.slice(-19), clean]
  }

  deleteAll() {
    this.state.notices = []
  }
}
```

```tsx app/client/src/live/NoticeBoard.tsx
'use client'
import { Live } from '@/core/client'
import { LiveNoticeBoard } from '@server/live/LiveNoticeBoard'

export function NoticeBoard() {
  const board = Live.use(LiveNoticeBoard)
  if (board.$errorCode === 'AUTH_DENIED') return <p>Sign in to see the notices.</p>
  return (
    <div>
      <button disabled={!board.$ready} onClick={() => void board.post({ text: 'Meeting at 3 p.m.' })}>
        Post
      </button>
      <ul>
        {board.$state.notices.map((notice, i) => (
          <li key={i}>{notice}</li>
        ))}
      </ul>
    </div>
  )
}
```

In a page, check at the start:

```tsx app/client/src/pages/admin.tsx
import { currentUser } from '@server/page'
import { notFound } from '../framework/control-flow'

export const title = 'Administration'
export const nav = false
export const cache = false

export default async function Admin() {
  const user = await currentUser()
  if (!user?.getRoles?.().includes('admin')) notFound()
  return <h1 className="p-10 text-3xl text-white">Only administrators read this</h1>
}
```

## Give someone a role

The first administrator comes from a command: [`bun run cli make:admin`](/docs/guias/contas#o-primeiro-administrador).

For any other role, with a database, it is the `role` column of the `users` table. Change it with `setRole`, which also updates the screens that person has open:

```ts scripts/make-moderator.ts
import { db } from '@server/db'
import { setRole } from '@server/db/accounts'

const email = process.argv[2] ?? ''
const account = db().query<{ id: number }, [string]>('SELECT id FROM users WHERE email = ?').get(email)
if (!account) throw new Error(`There is no account with the e-mail "${email}"`)
await setRole(account.id, 'moderator')
console.log(`${email} is now a moderator`)
```

```bash sozinho
bun scripts/make-moderator.ts ana@example.com
```

When it runs like this, outside the server, open screens take up to a minute to find out. Whoever loses the role leaves the protected component, and comes back automatically if they receive it again.

## "Only the owner may"

A rule that depends on the record goes **inside** the action, with the id of whoever called it:

```ts app/server/live/LiveNote.ts
import { LiveComponent, LiveError } from '@fluxstack/live'

const owners = new Map([[1, '1']]) // note → account id; in your app, the database

export class LiveNote extends LiveComponent<typeof LiveNote.defaultState> {
  static componentName = 'LiveNote'
  static publicActions = ['remove'] as const
  static updatableFields = [] as const
  static auth = { required: true }
  static defaultState = { removed: false }

  remove({ id }: { id: number }) {
    if (owners.get(id) !== this.$auth.session?.id) throw new LiveError('FORBIDDEN', 'This note is not yours.')
    this.state.removed = true
  }
}
```

> [!ATENCAO]
> In a `singleton`, `this.$auth` belongs to whoever opened the component **first**. To know who called, use the action's second parameter: `remove(data, { auth })`.

## Session

The session expires after two hours without use (`SESSION_LIFETIME`), and after seven days at most (`SESSION_MAX_LIFETIME`). Changing the password ends the sessions on the other devices.

For a mobile app or a script, `AUTH_DEFAULT_GUARD=token` makes the sign-in routes return a token, used in `Authorization: Bearer`.
