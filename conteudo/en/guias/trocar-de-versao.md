---
titulo: Deploy without downtime
descricao: Deploy while people are on the site. No request is lost, and open tabs do not break.
---

Stopping the old version and starting the new one takes a second or two. You can make sure nobody notices.

## The proxy waits

The way we recommend is to let [Caddy](https://caddyserver.com) hold the requests until the server is back:

```text
mysite.com {
	reverse_proxy localhost:3000 {
		lb_try_duration 30s
		lb_try_interval 100ms
	}
}
```

`lb_try_duration` must be longer than the whole switch, from stopping the container until the new one answers at `/api/ready`.

We measured it with 8 visitors and one container being replaced: with 30 s, no request was lost in three switches. Without those two lines, every switch loses a few. Only Caddy was measured.

Requests already in progress also finish: when stopping, the server waits up to 8 seconds for them (`SHUTDOWN_TIMEOUT_MS`).

## The two keys

Generate each one once, keep them with the server's secrets, and use the same ones in every version:

```bash sozinho
openssl rand -base64 32
```

| Variable | Without it |
| --- | --- |
| `LIVE_STATE_SECRET` | Open real-time screens start over on every deploy |
| `RSC_ACTIONS_KEY` | A form that was already open may fail when it is sent |

In production, the server warns at startup when one is missing.

## What people with the site open see

| The person | What happens |
| --- | --- |
| Clicks a link | The page loads in full, already on the new version |
| Is on a real-time screen | It reconnects by itself, and a notice offers to reload |
| Sends a form that was already open | It works, with `RSC_ACTIONS_KEY` |
| Opens something that loads on demand | The page reloads once, on the new version |
| Is signed in | Stays signed in, if the project has a database |

## When the state changes shape

An open tab keeps the old state of each Live Component. If the new version changes the **type** of a field, increase `stateVersion`:

```ts app/server/live/LiveFilter.ts
import { LiveComponent } from '@core/types/types'

export class LiveFilter extends LiveComponent<typeof LiveFilter.defaultState> {
  static componentName = 'LiveFilter'
  static stateVersion = 2 // filter was a string, and is now a list
  static publicActions = ['choose'] as const
  static updatableFields = [] as const
  static defaultState = { filter: [] as string[] }

  choose({ name }: { name: string }) {
    this.state.filter = [...this.state.filter, String(name).slice(0, 40)]
  }
}
```

State from another version is discarded, and the component starts from `defaultState`. Better still is not to need this: add a field with another name, and remove the old one in the next deploy.

## Database changes

[Migrations](/docs/guias/banco#mudar-uma-tabela) run when the new version starts. With a single container, the old one has already stopped, so there is no conflict. Recreating a table with millions of rows may take longer than the proxy's 30 seconds: do it in steps.

## Without a proxy, on Linux

With `SERVER_REUSE_PORT=true`, the new version starts on the same port before the old one stops. It works, but takes more care: for a few seconds both are serving, each with its own rooms. The recipe, with what we measured, is in the [repository guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/deploy.md#sem-proxy-em-linux-uma-versão-liga-antes-de-a-outra-parar) (in Portuguese).
