---
titulo: Complete accounts
descricao: Forgot password, e-mail confirmation, closing sign-up and creating the first administrator.
---

The screens are ready. To go live, two things are missing, and both are yours: how the e-mail is sent, and the address of the site. The screens and their addresses are in Portuguese:

| Screen | What it does |
| --- | --- |
| `/entrar` | Sign in and sign up |
| `/entrar/esqueci` | Asks for the link to change the password |
| `/entrar/nova-senha` | Opened by the link: changes the password and ends the sessions on every device |
| `/entrar/confirmar-email` | Opened by the link: a button confirms the e-mail |
| `/entrar/desfazer-email` | Opened from the notice sent to the old address: undoes an e-mail change |
| `/conta` | Whether the e-mail is confirmed, change the e-mail and change the password |

They are your files, in `app/client/src/pages/entrar/` and `app/client/src/pages/conta/`, and they work without JavaScript. A project created with `--empty` comes without them, with only the API routes.

In development nothing is missing: **the link appears in the terminal**. Create an account, ask for "Esqueci a senha" (forgot password) and open the address that `bun run dev` shows.

## Send the e-mail

Sending is a function of yours. Nothing in the framework depends on a service. With [Resend](https://resend.com), for example, the key comes from `.env`:

```ts config/mail.config.ts
import { config, defineConfig } from '@core/config/define'

export const mailConfig = defineConfig({ key: config.string('RESEND_API_KEY', '') })
```

```ts app/server/auth/mail.ts mudar
+import { mailConfig } from '@config/mail.config'
 import { appConfig } from '@config/system/app.config'
 import type { Mailer, MailMessage } from './contracts'
 
-export const mailer: Mailer | null = null
+const send: Mailer = async ({ to, subject, text, html }) => {
+  const response = await fetch('https://api.resend.com/emails', {
+    method: 'POST',
+    headers: { authorization: `Bearer ${mailConfig.key}`, 'content-type': 'application/json' },
+    body: JSON.stringify({ from: 'My site <hi@mysite.com>', to, subject, text, html }),
+  })
+  if (!response.ok) throw new Error(`The e-mail service answered ${response.status}`)
+}
+
+export const mailer: Mailer | null = mailConfig.key ? send : null
```

The `null` without a key matters: the build and the tests read this file too. The texts of the messages are right below, in the same file.

What is left is the address of the site, in the **server's** environment. The links are built from it, and never from the request of whoever asked:

```env
APP_URL=https://mysite.com
RESEND_API_KEY=
```

Without either one, in production, the server starts with a warning, and whoever asks for a link reads that the site cannot send e-mail.

If your function fails, the message goes back to the [queue](/docs/guias/segundo-plano) and is tried again. With a database, the queue survives a crash.

## Require a confirmed e-mail

By default, people who have not confirmed use the site as usual. Where it matters, check:

```ts app/client/src/pages/invite/actions.ts
'use server'
import { currentUser } from '@server/auth/action'
import { redirect } from '../../framework/control-flow'

export async function invite(): Promise<{ error?: string }> {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  if (!user.isEmailVerified?.()) return { error: 'Confirm your e-mail before inviting anyone.' }
  return {}
}
```

In a Live Component, it is `this.$auth.session?.emailVerified`.

## The first administrator

With a database (`--db sqlite` or `--db postgres`):

```bash sozinho
bun run cli make:admin ana@example.com
```

- **There is no account with this e-mail:** it asks for a name and a password and creates one, even with sign-up closed.
- **There is one, with the e-mail confirmed:** it shows whose it is and asks you to confirm. In a script, use `--yes`.
- **There is one, not confirmed:** it asks for a new password. A stranger may have created the account with your e-mail, and their password would open the role.

The role applies in `static auth = { roles: ['admin'] }` and in `user.getRoles?.()`. A server that is already running sees it within a minute.

> [!NOTA]
> The Docker image does not include the command line. With Postgres, run the command on your machine, with the production `DATABASE_URL`. With SQLite, the recipe is in the [repository guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/account-emails.md#o-primeiro-administrador) (in Portuguese).

## Close sign-up

For an internal system, put this in `.env`:

```env
AUTH_REGISTRATION=closed
```

The sign-up form disappears from `/entrar`, and the API answers 403. Whoever already has an account can still sign in.

> [!ATENCAO]
> With sign-up **open**, any visitor can find out whether an e-mail has an account: when they try to sign up with it, they read "Este e-mail já está em uso" ("This e-mail is already in use"). Forgot password and sign-in give nothing away. If knowing who your customers are is already a problem, close sign-up.

## What is already taken care of

- The link works once and expires: 1 hour for the password, 24 hours for the e-mail. Only its hash is stored in the database.
- Forgot password gives the same answer with and without an account.
- Changing the password ends the other sessions and sends a notice by e-mail. Whoever changed it stays signed in.
- When the account's e-mail changes, the old address is told. If it was confirmed, the notice carries a link that undoes the change for 7 days.
- Each kind of message is limited to five per hour (`AUTH_EMAILS_PER_HOUR`).
- Many wrong passwords coming from outside do not lock out someone who has already signed in to the account in that browser.

Behind a proxy, set `TRUST_PROXY=true`, or all visitors share the same limits.

## What does not come with it

Two-factor authentication, passkeys and company sign-in (SSO). For those, use an accounts library in place of these.

Sign-in with Google and GitHub does not come ready, but there is a [step-by-step guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/social-login.md) (in Portuguese) for these same accounts. It was tested with fake providers: check it with the real ones before you deploy.
