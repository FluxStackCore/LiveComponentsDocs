---
titulo: 6. Permissions
descricao: Only the person who created the event marks a question as answered.
---

Today any account can ask and vote. Marking a question as answered is only for the person who created the event.

The rule has to be on the server. Hiding the button helps the people using the app, but it protects nothing: the action can be called without it.

## In the database

```ts app/server/questions.ts mudar
 export async function createQuestion(eventId: number, authorId: number, text: string) {
   db().query('INSERT INTO questions (event_id, author_id, text) VALUES (?, ?, ?)').run(eventId, authorId, text)
   await revalidateTag(`questions:${eventId}`)
 }
+
+export async function toggleAnswered(eventId: number, questionId: number) {
+  db()
+    .query('UPDATE questions SET answered = 1 - answered WHERE id = ? AND event_id = ?')
+    .run(questionId, eventId)
+  await revalidateTag(`questions:${eventId}`)
+}
```

## In the component

```ts app/server/live/LiveQuestions.ts mudar
 import { LiveComponent, LiveError } from '@fluxstack/live'
-import { createQuestion, listQuestions, toggleVote, type Question } from '@server/questions'
+import { findEvent } from '@server/events'
+import { createQuestion, listQuestions, toggleAnswered, toggleVote, type Question } from '@server/questions'
 import { EventRoom } from './rooms/EventRoom'
...
-  static publicActions = ['ask', 'vote'] as const
+  static publicActions = ['ask', 'vote', 'answer'] as const
   static updatableFields = [] as const
   static mountFields = ['eventId', 'questions'] as const
-  static defaultState = { eventId: 0, questions: [] as Question[] }
+  static actionRateLimit = { maxCalls: 5, windowMs: 1000 }
+  static defaultState = { eventId: 0, isOwner: false, questions: [] as Question[] }
 
   protected override async onMount() {
+    this.state.isOwner = this.ownsEvent()
     this.eventRoom().on('changed', () => this.refresh())
...
+  async answer({ id }: { id: number }) {
+    if (!this.ownsEvent()) throw new LiveError('FORBIDDEN', 'Only the person who created the event can do this.')
+    await toggleAnswered(this.state.eventId, Number(id))
+    this.notify()
+  }
+
+  private ownsEvent() {
+    return this.$auth.authenticated && findEvent(this.state.eventId)?.ownerId === this.currentUserId()
+  }
+
   private eventRoom() {
```

`isOwner` goes to the screen only to show the button. The one who decides is `ownsEvent()`, called again inside the action.

`actionRateLimit` refuses more than five calls per second from each person. That way nobody floods the event with a program.

## On the screen

```tsx app/client/src/live/Questions.tsx mudar
               {question} <span className="text-gray-400">({author})</span>
             </p>
+            {live.$state.isOwner && (
+              <button
+                disabled={!live.$ready}
+                onClick={() => void attempt(() => live.answer({ id }))}
+                className="btn-theme-ghost ml-auto"
+              >
+                {answered ? 'Reopen' : 'Answered'}
+              </button>
+            )}
           </li>
```

## Check it

- Sign in with the account that created the event: the "Answered" button appears.
- With another account, it does not.
- Mark a question: it goes to the end of the list, crossed out, on both screens.

Rules by role, such as "admins only", have a shortcut: see [Sign-in and permissions](/docs/guias/login).
