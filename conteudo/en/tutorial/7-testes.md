---
titulo: 7. Tests and build
descricao: Test the rules, the form and the real time, and make the production build.
---

## Test the rules

`bun test` uses a new database, in memory. Your real data is not touched.

```ts tests/questions.test.ts
import { beforeAll, expect, it } from 'bun:test'
import { SqliteUserProvider } from '@server/db/accounts'
import { createEvent } from '@server/events'
import { createQuestion, listQuestions, toggleAnswered, toggleVote } from '@server/questions'

let user = 0
let event = 0

beforeAll(async () => {
  const account = await new SqliteUserProvider().createUser({ name: 'Ana', email: 'ana@test.com', password: 'secret' })
  user = account.getAuthId()
  event = await createEvent('Class', user)
  await createQuestion(event, user, 'First?')
  await createQuestion(event, user, 'Second?')
})

const texts = async () => (await listQuestions(event)).map(({ text }) => text)

it('the most voted rises, and voting again removes the vote', async () => {
  const [, second] = await listQuestions(event)
  await toggleVote(event, second!.id, user)
  expect(await texts()).toEqual(['Second?', 'First?'])
  await toggleVote(event, second!.id, user)
  expect(await texts()).toEqual(['First?', 'Second?'])
})

it('the answered one goes to the end', async () => {
  const [first] = await listQuestions(event)
  await toggleAnswered(event, first!.id)
  expect(await texts()).toEqual(['Second?', 'First?'])
})

it('does not touch a question from another event', async () => {
  const [question] = await listQuestions(event)
  await toggleVote(event + 1, question!.id, user)
  expect((await listQuestions(event))[0]?.votes).toBe(0)
})
```

The test goes through the cache too: if a `revalidateTag` were missing, the order would not change and it would fail.

## Test the form and the real time

`runAction` calls a Server Action the way the form would. `testLive` connects several clients to an in-memory server. Neither one opens a browser:

```ts tests/live.test.ts
import { expect, it } from 'bun:test'
import { testLive } from '@fluxstack/live-client/testing'
import { create } from '@client/src/pages/new/actions'
import { SqliteUserProvider } from '@server/db/accounts'
import { createEvent } from '@server/events'
import { LiveQuestions } from '@server/live/LiveQuestions'
import { EventRoom } from '@server/live/rooms/EventRoom'
import { runAction } from '@server/testing'

const newEvent = (title: string) => {
  const form = new FormData()
  form.set('title', title)
  return form
}

it('only someone signed in creates an event', async () => {
  expect(await runAction(create, { args: [{}, newEvent('Class')] })).toEqual({ redirect: '/entrar' })
  const user = { name: 'Bea', email: 'bea@test.com' }
  const answer = await runAction(create, { user, args: [{}, newEvent('Class')] })
  expect(answer).toMatchObject({ redirect: expect.stringContaining('/events/') })
})

it('the question appears for the others, and only the owner answers it', async () => {
  const accounts = new SqliteUserProvider()
  const owner = (await accounts.createUser({ name: 'Carl', email: 'carl@test.com', password: 'secret' })).getAuthId()
  const student = (await accounts.createUser({ name: 'Dana', email: 'dana@test.com', password: 'secret' })).getAuthId()
  const eventId = await createEvent('Class', owner)

  const live = await testLive({ components: [LiveQuestions], rooms: [EventRoom] })
  const enter = async (id: number) =>
    (await live.connect({ user: { id: String(id) } })).mount(LiveQuestions, { initialState: { eventId } })
  const [ownerScreen, studentScreen] = [await enter(owner), await enter(student)]

  await studentScreen.call('ask', { text: 'Is it on the exam?' })
  await ownerScreen.waitFor(({ questions }) => questions[0]?.text === 'Is it on the exam?')

  const { id } = ownerScreen.state.questions[0]!
  await expect(studentScreen.call('answer', { id })).rejects.toThrow('Only the person who created the event')
  await ownerScreen.call('answer', { id })
  await studentScreen.waitFor(({ questions }) => questions[0]?.answered === true)
  await live.close()
})
```

```bash
bun test
```

## Make the production build

```bash
bun run build
```

The build checks the types, prepares the JavaScript and renders the pages with a fixed address ahead of time. A type error makes it stop.

The home page reads the database, so the build uses the `data/app.sqlite` on your machine. As soon as the server starts, it renders the page again with the data it finds there.

## Run it as in production

```bash
bun run start
```

It starts and shows a few warnings: what is missing for a real site. We will fix them all in the next chapter.

## Check it

- `bun test` passes, with six tests.
- `http://localhost:3000` answers with the build.
