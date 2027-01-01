---
titulo: Forms
descricao: A Server Action from start to finish, with validation, errors on the screen and security.
---

A **Server Action** is a server function that the form calls. You create no route and write no `fetch`, and the page comes back updated in the same response.

## The action

```ts app/client/src/pages/contact/actions.ts
'use server'
import { actionRequest, parseInput, t } from '@server/action'
import { getRateLimiter } from '@server/auth'

export interface State {
  sent?: boolean
  errors?: Record<string, string>
  text?: string
}

const Contact = t.Object({
  email: t.String({ format: 'email', maxLength: 200, error: 'Enter a valid e-mail.' }),
  text: t.String({ pattern: '\\S', maxLength: 1000, error: 'Write the message, up to 1000 characters.' }),
})

export async function send(_state: State, form: FormData): Promise<State> {
  const input = parseInput(Contact, form)
  if (!input.ok) return { errors: input.errors, text: String(form.get('text') ?? '') }

  const times = await getRateLimiter().hit(`contact:${actionRequest().ip}`, 60)
  if (times > 5) return { errors: { text: 'Too many messages in a row. Wait a minute.' }, text: input.data.text }

  console.log('Message from', input.data.email) // here you save it or send the e-mail
  return { sent: true }
}
```

`parseInput` returns only the fields in the schema, already converted, or one message for each field with a problem. `t.Numeric()` becomes a number, `t.Date()` becomes a date, `t.BooleanString()` becomes true or false: do not convert them again.

## The screen

```tsx app/client/src/pages/contact/Form.tsx
'use client'
import { useActionState } from 'react'
import { send } from './actions'

export function Form() {
  const [state, action, pending] = useActionState(send, {})
  if (state.sent) return <p role="status">We got your message.</p>
  return (
    <form action={action} className="flex flex-col gap-3">
      <input name="email" type="email" aria-label="E-mail" className="input-theme" />
      {state.errors?.email && <p role="alert">{state.errors.email}</p>}
      <textarea name="text" aria-label="Message" defaultValue={state.text} className="input-theme" />
      {state.errors?.text && <p role="alert">{state.errors.text}</p>}
      <button disabled={pending} className="btn-theme self-start">
        Send
      </button>
    </form>
  )
}
```

```tsx app/client/src/pages/contact/index.tsx
import { Form } from './Form'

export const title = 'Contact'

export default function Contact() {
  return (
    <div className="mx-auto max-w-xl p-10 text-white">
      <h1 className="mb-4 text-3xl">Contact</h1>
      <Form />
    </div>
  )
}
```

React clears the fields after the form is sent. That is why the action returns the rejected `text`, so the person does not have to write it again.

This form works even without JavaScript, because `action` receives exactly what came from `useActionState`.

## Security

**Every action is a public address.** Anyone can call it with any value, even if the button is never shown to them. Inside each one:

1. Check who it is, with `currentUser()`, and whether they may touch **that** record.
2. Validate the input with `parseInput`.
3. Limit how often anything expensive can run.
4. Return only what the person is allowed to see.

A `'use server'` file publishes **every** function it exports. Keep helpers in another file.

The framework takes care of the origin of the request, the CSRF token and the maximum size.

## After saving

- `await revalidateTag('x')`: the pages that use the data are rendered again, and whoever sent the form already gets the new one.
- `redirect('/x')`: the destination page comes in the same response.
- Return a state: to show an error or a confirmation in the form itself.

## More

- [Receive a file](/docs/guias/arquivos#num-formulario) in the form.
- [Test the action](/docs/guias/testes#um-formulario), with and without someone signed in.
