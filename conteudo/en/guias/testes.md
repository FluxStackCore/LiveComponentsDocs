---
titulo: Tests
descricao: Rules, routes, forms and real time, with what Bun already includes and without opening a browser.
---

```bash
bun test
```

It runs whatever is in `tests/`, with the same import shortcuts as the project (`@server/...`). The test database is new, and uploaded files go to a temporary folder: your data is not touched.

## A route, without opening a port

```ts tests/health.test.ts
import { beforeAll, expect, it } from 'bun:test'
import { appInstance } from '@server/app'
import { initAuth } from '@server/auth'

beforeAll(() => void initAuth()) // in the app, index.ts is what turns sign-in on

const request = (path: string, options?: RequestInit) =>
  appInstance.handle(new Request(`http://localhost${path}`, options))

it('the API is up', async () => {
  const response = await request('/api/health')
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ status: 'ok' })
})

it('people who are not signed in cannot see the users', async () => {
  expect((await request('/api/users')).status).toBe(401)
})
```

`appInstance` has the routes, but neither the plugins nor sign-in. The CSRF token, for example, is not required here. And, without `initAuth()`, every route that requires sign-in answers 500.

## A form

`runAction` runs a Server Action with the request it would have, with or without someone signed in. This action requires sign-in:

```ts app/client/src/pages/nickname/actions.ts
'use server'
import { parseInput, t } from '@server/action'
import { currentUser } from '@server/auth/action'
import { redirect } from '../../framework/control-flow'

const Nickname = t.Object({ nickname: t.String({ pattern: '\\S', maxLength: 20, error: 'Write a nickname.' }) })

export async function changeNickname(_state: object, form: FormData): Promise<{ error?: string; changed?: string }> {
  if (!(await currentUser())) redirect('/entrar')
  const input = parseInput(Nickname, form)
  return input.ok ? { changed: input.data.nickname.trim() } : { error: input.errors.nickname ?? 'Invalid data.' }
}
```

```ts tests/nickname.test.ts
import { expect, it } from 'bun:test'
import { changeNickname } from '@client/src/pages/nickname/actions'
import { runAction } from '@server/testing'

const form = (nickname: string) => {
  const data = new FormData()
  data.set('nickname', nickname)
  return data
}

it('people who are not signed in go to the sign-in page', async () => {
  expect(await runAction(changeNickname, { args: [{}, form('Nina')] })).toEqual({ redirect: '/entrar' })
})

it('signed-in people can change it, and blank is not accepted', async () => {
  const user = { name: 'Ana', email: 'ana@example.com' }
  expect(await runAction(changeNickname, { user, args: [{}, form(' Nina ')] })).toEqual({ value: { changed: 'Nina' } })
  const { value } = await runAction(changeNickname, { user, args: [{}, form('')] })
  expect(value?.error).toBe('Write a nickname.')
})
```

The result is `{ value }`, `{ redirect }` or `{ notFound: true }`. The account in `user` is created the first time, in the test database.

## Real time

`testLive` starts a real server, in memory, and connects as many clients as you want. The checks are the same as in production: sign-in, `publicActions`, `updatableFields`, rooms and lost connections.

```ts app/server/live/LiveScoreboard.ts
import { LiveComponent } from '@core/types/types'

export class LiveScoreboard extends LiveComponent<typeof LiveScoreboard.defaultState> {
  static componentName = 'LiveScoreboard'
  static singleton = true
  static publicActions = ['score', 'reset'] as const
  static actionAuth = { reset: { roles: ['referee'] } }
  static updatableFields = [] as const
  static defaultState = { goals: 0 }

  score() {
    this.state.goals++
  }

  reset() {
    this.state.goals = 0
  }
}
```

```ts tests/scoreboard.test.ts
import { expect, it } from 'bun:test'
import { testLive } from '@fluxstack/live-client/testing'
import { LiveScoreboard } from '@server/live/LiveScoreboard'

it('the goal shows for both, and only the referee resets', async () => {
  const live = await testLive({ components: [LiveScoreboard] })
  const fan = await (await live.connect()).mount(LiveScoreboard)
  const referee = await (await live.connect({ user: { id: '1', roles: ['referee'] } })).mount(LiveScoreboard)

  await fan.call('score')
  await referee.waitFor((state) => state.goals === 1)

  await expect(fan.call('reset')).rejects.toThrow()
  await referee.call('reset')
  await fan.waitFor((state) => state.goals === 0)
  await live.close()
})

it('whoever drops comes back to the current score', async () => {
  const live = await testLive({ components: [LiveScoreboard] })
  const ana = await live.connect()
  const scoreboard = await ana.mount(LiveScoreboard)
  const other = await (await live.connect()).mount(LiveScoreboard)
  ana.goOffline()
  await other.call('score')
  await ana.goOnline()
  await scoreboard.waitFor((state) => state.goals === 1)
  await live.close()
})
```

- `await component.call('action', data)` finishes with the new state already received.
- `component.set('field', value)` writes like the screen's `$field`.
- For a component with rooms, pass them in `rooms: [YourRoom]`.

## A rule

Keep the rules in ordinary functions, outside routes and components. Testing becomes calling and checking. [Chapter 7 of the tutorial](/docs/tutorial/7-testes) does this with a database and a cache.

## The whole site

To click buttons and open two windows, use [Playwright](https://playwright.dev) against `bun run start`. In each test, wait for the button to stop being disabled: it is the sign that the connection is ready.

## Before you deploy

```bash
bun run lint
bun run build
```

`bun run build` checks the types and the links, and stops if there is an error.
