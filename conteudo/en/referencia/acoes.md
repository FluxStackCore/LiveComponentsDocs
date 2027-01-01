---
titulo: Server Actions
descricao: The functions available inside an action, and the configuration options.
---

Guide with examples: [Forms](/docs/guias/formularios).

## Declare

In a file that starts with `'use server'`, every exported `async` function is an action. You can also write `'use server'` on the first line of a function inside a server component.

| Call | Signature |
| --- | --- |
| `<form action={action}>` | `(form: FormData)` |
| `useActionState(action, initial)` | `(state, form: FormData)` |
| From an event, in `startTransition` | Whatever you want, with plain data |

## Inside the action

| Function | From | What it does |
| --- | --- | --- |
| `parseInput(schema, input)` | `@server/action` | `{ ok: true, data }` or `{ ok: false, errors }`, with the message for each field |
| `t` | `@server/action` | Elysia's schemas |
| `saveUpload(file, { folder })` | `@server/action` | Saves the [file from a form](/docs/guias/arquivos#num-formulario) and returns its address |
| `actionRequest()` | `@server/action` | `{ url, headers, ip, cookies }` |
| `currentUser()` | `@server/auth/action` | Who is signed in, or `null` |
| `login({ email, password })` | `@server/auth/action` | Signs in. `{ ok: true, user }` or `{ ok: false, retryAfter? }` |
| `register({ name, email, password })` | `@server/auth/action` | Creates the account and signs in |
| `requestPasswordReset(email)`, `resetPassword(token, password)` | `@server/auth/action` | ["Forgot password"](/docs/guias/contas) |
| `requestEmailVerification(user, newEmail?)`, `verifyEmail(token)` | `@server/auth/action` | Confirms the e-mail, or changes it to another one |
| `changeOwnPassword(current, newPassword)`, `checkPassword(user, password)` | `@server/auth/action` | Changes the password of the signed-in person, or only checks it |
| `actionGuard()` | `@server/auth/action` | `logout()` and whatever else login has |
| `getRateLimiter().hit(key, seconds)` | `@server/auth` | Counts and returns how many times, within that period |
| `revalidateTag`, `revalidatePath` | `@server/cache` | Drop data and pages |
| `after(fn)` | `@server/background` | Runs after the response |

`cookies.set(name, value, { maxAge })` writes with `httpOnly`, `sameSite=lax` and, in production, `secure`.

The ones that send e-mail need [sending to be configured](/docs/guias/contas#mandar-o-e-mail). To test an action, [`runAction`](/docs/guias/testes#um-formulario).

## How it behaves

- The actions of a tab run one at a time, in order.
- An empty field arrives as `''`. In `parseInput`, an empty `t.Optional` field is treated as missing.
- A thrown error shows the `_error.tsx` of the folder. For what is expected, return a state.
- If the server does not answer, the form stays as it is, with a notice to try again. The submission **may have arrived**: an action that cannot repeat must recognize the repetition.

## Values attached to the action

| How it arrives | In the HTML |
| --- | --- |
| Outside variable, in an action declared in the server component | Encrypted |
| `action.bind(null, value)` or `<input type="hidden">` | **Readable and changeable** |

Even encrypted, the value can be sent again. Check the permission.

## Configuration

| Variable | Default | Use |
| --- | --- | --- |
| `RSC_ACTIONS_MAX_BODY_BYTES` | `1048576` | Maximum size of the submission |
| `RSC_ACTIONS_ALLOWED_ORIGINS` | empty | Public addresses, if the proxy changes the `Host` |
| `RSC_ACTIONS_KEY` | random, made in the build | Keeps open forms working across deploys |
