---
titulo: Background work
descricao: What nobody needs to wait for, with retries and schedules.
---

There are two ways, both from `@server/background`:

| | `after(fn)` | `defineJob({ ... })` |
| --- | --- | --- |
| When it runs | Right after the response | When there is a free slot, at a set time, or repeatedly |
| If it fails | It goes to the log | It tries again, waiting longer each time |
| If the server crashes | It is lost | It comes back, if there is a [database](/docs/guias/banco) |
| Good for | Recording a visit | E-mail, billing, reports, cleanup |

## A job

```ts app/server/jobs/welcome.ts
import { defineJob } from '@server/background'

export const welcome = defineJob({
  name: 'welcome',
  run: async ({ accountId }: { accountId: number }, { signal }) => {
    signal.throwIfAborted()
    console.log('Sending the welcome e-mail to account', accountId) // here, your e-mail service
  },
})
```

Export it from the folder's `index.ts`. That is how the server finds it at startup:

```ts app/server/jobs/index.ts mudar
-export {}
+export { welcome } from './welcome'
+export { cleanup } from './cleanup'
```

And put it in the queue, from an action, route, page or Live Component:

```ts app/server/signup.ts
import { after } from '@server/background'
import { welcome } from '@server/jobs'

export async function onSignUp(accountId: number) {
  await welcome.enqueue({ accountId })
  await welcome.enqueue({ accountId }, { delay: 3600 }) // again, in one hour
  after(() => console.log('The response has already gone out'))
}
```

## Repeat

```ts app/server/jobs/cleanup.ts
import { defineJob } from '@server/background'

export const cleanup = defineJob({
  name: 'cleanup',
  every: '0 3 * * *', // every day at 3 a.m., in the server's time zone
  single: true, // one at a time
  run: () => console.log('Deleting what has expired'),
})
```

`every` uses the five cron fields: minute, hour, day, month and day of the week. If the server was off at that time, the job runs once at startup (with a database).

## Two things to watch

- **A job may run twice.** If the server crashes after sending the e-mail and before recording it, the job comes back. Record what has already been done, or use the service's idempotency key.
- **Send ids, not data.** The content stays in the database until the job ends. No passwords or tokens.

## See what failed

`GET /api/jobs` shows how many are waiting, running and failed, with the reason. `POST /api/jobs/:id/retry` sends one again. In production, both require `Authorization: Bearer` with the `MONITORING_TOKEN`.

Everything runs in the site's own process, up to five at a time (`JOBS_CONCURRENCY`). Heavy computation blocks the pages; for that, start a Bun `Worker`.
