---
titulo: 5. Real time
descricao: Questions and votes that show up right away for everyone at the event.
---

This is the part that gives the app its name. A question someone sends has to appear on every screen, without anyone reloading.

In FluxStack this is a **Live Component**: a class on the server with a state. When the state changes, the screens change. Since each question has an `id`, only the one that changed travels.

## Questions in the database

```ts app/server/questions.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Question {
  id: number
  text: string
  author: string
  votes: number
  answered: boolean
}

type Row = Omit<Question, 'answered'> & { answered: number }

/** Most voted first; the answered ones go to the end. */
export const listQuestions = cached(
  async (eventId: number): Promise<Question[]> =>
    db()
      .query<Row, [number]>(
        `SELECT questions.id, text, answered, users.name AS author,
           (SELECT COUNT(*) FROM votes WHERE question_id = questions.id) AS votes
         FROM questions JOIN users ON users.id = author_id
         WHERE event_id = ? ORDER BY answered, votes DESC, questions.id LIMIT 200`,
      )
      .all(eventId)
      .map((row) => ({ ...row, answered: row.answered === 1 })),
  { key: 'questions', tags: (eventId) => [`questions:${eventId}`] },
)

export async function createQuestion(eventId: number, authorId: number, text: string) {
  db().query('INSERT INTO questions (event_id, author_id, text) VALUES (?, ?, ?)').run(eventId, authorId, text)
  await revalidateTag(`questions:${eventId}`)
}

/** Votes; if the person had already voted, removes the vote. */
export async function toggleVote(eventId: number, questionId: number, userId: number) {
  const exists = db().query('SELECT 1 FROM questions WHERE id = ? AND event_id = ?').get(questionId, eventId)
  if (!exists) return
  const { changes } = db()
    .query('DELETE FROM votes WHERE question_id = ? AND user_id = ?')
    .run(questionId, userId)
  if (changes === 0) db().query('INSERT INTO votes (question_id, user_id) VALUES (?, ?)').run(questionId, userId)
  await revalidateTag(`questions:${eventId}`)
}
```

## One room per event

Whoever is at event 1 should not receive the questions of event 2. A **room** brings together only the people who matter:

```ts app/server/live/rooms/EventRoom.ts
import { LiveRoom } from '@fluxstack/live'

export class EventRoom extends LiveRoom<Record<string, never>, Record<string, never>, { changed: null }> {
  static roomName = 'event'
  static presence = true // keeps track of who is in the room
  static defaultState = {}
  static defaultMeta = {}
}
```

`changed` is the event the components in the room send to each other. `presence` keeps the list of who is in it: one entry per person, even with several tabs.

## The component on the server

```ts app/server/live/LiveQuestions.ts
import { LiveComponent, LiveError } from '@fluxstack/live'
import { createQuestion, listQuestions, toggleVote, type Question } from '@server/questions'
import { EventRoom } from './rooms/EventRoom'

export class LiveQuestions extends LiveComponent<typeof LiveQuestions.defaultState> {
  static componentName = 'LiveQuestions'
  static publicActions = ['ask', 'vote'] as const
  static updatableFields = [] as const
  static mountFields = ['eventId', 'questions'] as const
  static defaultState = { eventId: 0, questions: [] as Question[] }

  protected override async onMount() {
    this.eventRoom().on('changed', () => this.refresh())
    await this.eventRoom().join()
    await this.refresh()
  }

  async ask({ text }: { text: string }) {
    const clean = String(text).trim()
    if (!clean || clean.length > 200) throw new LiveError('TEXT', 'Write a question of up to 200 characters.')
    await createQuestion(this.state.eventId, this.currentUserId(), clean)
    this.notify()
  }

  async vote({ id }: { id: number }) {
    await toggleVote(this.state.eventId, Number(id), this.currentUserId())
    this.notify()
  }

  private eventRoom() {
    return this.$room(EventRoom, String(this.state.eventId))
  }

  private notify() {
    this.eventRoom().emit('changed', null, { includeSelf: true })
  }

  private currentUserId(): number {
    const { session } = this.$auth
    if (!session) throw new LiveError('NOT_SIGNED_IN', 'Sign in to take part.')
    return Number(session.id)
  }

  private async refresh() {
    this.state.questions = await listQuestions(this.state.eventId)
  }
}
```

It is worth reading slowly, because this is the heart of the app:

- **`publicActions`** lists what the browser may call. It cannot reach the rest of the class.
- **`updatableFields = []`** stops anyone from writing to the state directly. **`mountFields`** opens an exception only when mounting: the screen says which event it belongs to and what it is already showing. Right after that, `refresh()` replaces the questions with the ones from the database.
- **`includeSelf`** makes the event reach the sender too. Without it, `emit` tells only the **others**, and whoever voted would not see their own vote.
- **`$auth`** is who signed in to the site. You do not have to connect anything: the login from chapter 4 already works here.
- **`LiveError`** is the expected error, and its message reaches the screen. A plain `Error` goes to the server log, as a failure.

## The screen

```tsx app/client/src/live/Questions.tsx
'use client'
import { useState, type FormEvent } from 'react'
import { Live } from '@/core/client'
import { LiveQuestions } from '@server/live/LiveQuestions'
import type { EventRoom } from '@server/live/rooms/EventRoom'
import type { Question } from '@server/questions'
import { RscLink } from '../framework/RscLink'
import { useSessionUser } from '../hooks/useSessionUser'

export function Questions({ eventId, questions }: { eventId: number; questions: Question[] }) {
  const live = Live.use(LiveQuestions, { initialState: { eventId, questions } })
  const people = live.$room<EventRoom>(`event:${eventId}`).presence
  const user = useSessionUser()
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  async function attempt(action: () => Promise<unknown>) {
    setError('')
    try {
      await action()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'That did not work. Try again.')
    }
  }

  function send(event: FormEvent) {
    event.preventDefault()
    void attempt(async () => {
      await live.ask({ text })
      setText('')
    })
  }

  return (
    <section className="mt-6">
      <p className="text-gray-400">People here now: {people.length}</p>
      {user ? (
        <form onSubmit={send} className="mt-4 flex gap-3">
          <input
            value={text}
            onChange={({ target }) => setText(target.value)}
            aria-label="Your question"
            placeholder="Write your question"
            className="input-theme flex-1"
          />
          <button disabled={!live.$ready} className="btn-theme">
            Ask
          </button>
        </form>
      ) : (
        <p className="mt-4 text-gray-300">
          <RscLink href="/entrar" className="underline">
            Sign in
          </RscLink>{' '}
          to ask and vote.
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-red-400">
          {error}
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {live.$state.questions.map(({ id, text: question, author, votes, answered }) => (
          <li key={id} className="flex items-center gap-4 rounded-lg border border-white/10 px-4 py-3">
            <button
              disabled={!live.$ready || !user}
              onClick={() => void attempt(() => live.vote({ id }))}
              aria-label={`Vote for: ${question}`}
              className="btn-theme-outline"
            >
              ▲ {votes}
            </button>
            <p className={answered ? 'text-gray-500 line-through' : 'text-white'}>
              {question} <span className="text-gray-400">({author})</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

`Live.use` returns the state in `$state` and the actions as functions, with the types of the class. `$ready` becomes `true` when the actions can be called. `$room(...).presence` is the list of who is in the room, and the screen updates when it changes.

## Put it on the page

```tsx app/client/src/pages/events/[id].tsx
import { findEvent } from '@server/events'
import { listQuestions } from '@server/questions'
import { notFound } from '../../framework/control-flow'
import { LivePage } from '../../framework/LivePage'
import type { PageProps, RouteParams } from '../../framework/routes'
import { Questions } from '../../live/Questions'

type Params = RouteParams<'events/[id]'>

export const title = async ({ id }: Params) => (await findEvent(Number(id)))?.title ?? 'Event'

export default async function EventPage({ params }: PageProps<'events/[id]'>) {
  const event = await findEvent(Number(params.id))
  if (!event) notFound()
  return (
    <LivePage title={event.title} description={`with ${event.owner}`}>
      <Questions eventId={event.id} questions={await listQuestions(event.id)} />
    </LivePage>
  )
}
```

`LivePage` opens the connection. The questions are already in the HTML, so the page appears complete even before it connects.

## Check it

- Open the same event in two browsers, with two accounts. The counter shows two people.
- Send a question in one: it appears in the other.
- Vote in both: the most voted rises. Voting again removes the vote.
