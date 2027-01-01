---
titulo: Typed API
descricao: Create a route, check what goes in and what comes out, and call it with types.
---

For your own pages, Server Components and Server Actions are usually enough. Write a route when **another program** will call it: a mobile app, a webhook, a script. Or when the screen needs to fetch something after it is open.

## Create the route

```ts app/server/routes/tasks.routes.ts
import { Elysia, t } from 'elysia'

const Task = t.Object({ id: t.Number(), title: t.String(), done: t.Boolean() })
const Failure = t.Object({ success: t.Literal(false), error: t.String() })

const tasks = [{ id: 1, title: 'Read the docs', done: false }] // in your app, the database

export const tasksRoutes = new Elysia({ prefix: '/tasks', tags: ['Tasks'] })
  .get('/', () => tasks, {
    response: t.Array(Task),
    detail: { summary: 'List tasks', description: 'Every task.' },
  })
  .post(
    '/',
    ({ body, status }) => {
      const task = { id: tasks.length + 1, title: body.title, done: false }
      tasks.push(task)
      return status(201, task)
    },
    {
      body: t.Object({ title: t.String({ minLength: 1, maxLength: 100 }) }),
      response: { 201: Task },
      detail: { summary: 'Create a task', description: 'Creates a task that is not done yet.' },
    },
  )
  .get(
    '/:id',
    ({ params, status }) =>
      tasks.find(({ id }) => id === params.id) ?? status(404, { success: false, error: 'Task not found' }),
    {
      params: t.Object({ id: t.Numeric() }),
      response: { 200: Task, 404: Failure },
      detail: { summary: 'Get a task', description: 'One task, by id.' },
    },
  )
```

And plug it in:

```ts app/server/routes/index.ts mudar
+import { tasksRoutes } from './tasks.routes'
 import { usersRoutes } from './users.routes'
...
   // Register routes
+  .use(tasksRoutes)
   .use(authRoutes)
```

It answers at `/api/tasks` and already shows up in `/swagger`, with a button to try it. In production that screen is closed: `SWAGGER_ENABLED=true` opens it, and `SWAGGER_AUTH_ENABLED=true` with `SWAGGER_AUTH_PASSWORD` asks for a password.

The schema checks both sides. Bad input never reaches your function: the response is 422, with the field and the reason, in Portuguese. Output that does not match `response` becomes an error, instead of leaking a field by accident.

## Call it with types

```tsx app/client/src/live/TaskList.tsx
'use client'
import { useEffect, useState } from 'react'
import { api } from '@client/src/lib/eden-api'

export function TaskList() {
  const [titles, setTitles] = useState<string[]>([])
  const [problem, setProblem] = useState('')

  useEffect(() => {
    void api.tasks.get().then(({ data, error }) => {
      if (error) setProblem('Could not load the tasks.')
      else setTitles(data.map((task) => task.title))
    })
  }, [])

  async function create(title: string) {
    const { data, error } = await api.tasks.post({ title })
    if (error) setProblem(error.status === 422 ? 'Write a title of up to 100 characters.' : 'Try again.')
    else setTitles((current) => [...current, data.title])
  }

  return (
    <div>
      <button onClick={() => void create('Write a test')}>New task</button>
      <ul>
        {titles.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
      {problem && <p role="alert">{problem}</p>}
    </div>
  )
}
```

`api` knows the routes through TypeScript, with no generated code. An address with a parameter becomes a function: `api.tasks({ id: 1 }).get()`.

`error` carries `status` and `value`. TypeScript only gives you `data` after you handle the error.

## Who can call it

`.use(auth())`, from `@server/auth`, requires sign-in on every route below it and provides `user`. Without a sign-in, the response is 401.

Requests that write (POST, PUT, DELETE) need the **CSRF token**. In the browser, every `fetch` to your site already sends it on its own, including the ones made by libraries. From outside the browser, use `Authorization: Bearer` with no cookie, or fetch the token:

```bash sozinho
TOKEN=$(curl -s -c cookies.txt http://localhost:3000/api/__csrf | grep -o '[0-9a-f]\{64\}')
curl -b cookies.txt -H "X-CSRF-Token: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"title":"From the terminal"}' http://localhost:3000/api/tasks
```

## Errors always in the same shape

Every error response carries `{ success: false, error }`, and almost always `message`: the route that does not exist, the malformed JSON, the missing sign-in and whatever your route refuses.

- **`error`** is the code, such as `NOT_FOUND` or `Unauthenticated`. It is what a program compares.
- **`message`** is the text for a person, in Portuguese. It may change from one version to the next.
- In a 422, the field is in `property`, and `error` is already the sentence.
