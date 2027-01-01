---
titulo: Known limits
descricao: What FluxStack does not do, or has not been tested yet. Read it before you choose.
---

Every framework has limits. These are ours in version 1.27.0.

## One server

**What is supported is one process.** The real-time components, the rooms and the job queue live in its memory.

- **Rooms do not cross servers.** Two people on different replicas do not see each other.
- **With [Postgres](/docs/guias/postgres), several servers share accounts, sessions and jobs.** Real time and the in-memory cache still belong to each one.
- **With Redis, only outside a full FluxStack project.** The `@fluxstack/live-redis` package already shares rooms and `singleton` components between servers, but its options only exist when you [build the `LiveServer` yourself](/docs/guias/outros-servidores#varios-servidores). It is experimental, and nobody uses it in production yet.
- **A deploy drops the connections for a few seconds.** The browser comes back by itself, but what was only in memory is lost. See [Deploy without downtime](/docs/guias/trocar-de-versao).

One process handles a lot, and you can grow by moving to a bigger machine. If you already know you will need several, choose another tool for the real time.

## What is lost on restart

| What | Without a database | With `--db sqlite` or `--db postgres` |
| --- | --- | --- |
| Accounts and sessions | Lost | Kept |
| Jobs in the queue | Lost | Kept |
| State of an ordinary component | Comes back from the browser, if there is a `LIVE_STATE_SECRET` | Same |
| State of a `singleton` and of a room | Lost | Lost: save what matters yourself |

## Bun only

The server does not run on Node.js. If that is your case, Live Components [work on their own](/docs/guias/outros-servidores) with Express or Fastify.

## Pages

- **RSC or SPA mode only for the whole project.** You cannot mix them per page.
- **Images are converted in the build.** A photo someone uploads is served as it arrived.
- **There are no parallel or intercepted routes.** A modal is a client component.
- **Libraries that import `next/*` do not run.** Look for their plain React version.

## Accounts

- **No two-factor, passkeys or SSO.** Signing in with Google and GitHub has a guide, but it is not turned on by default.
- **With sign-up open, it is possible to find out whether an e-mail has an account.** [The reason and the way out](/docs/guias/contas#fechar-o-cadastro).

## Database

- **There is no ORM**, and no way to undo a migration: the fix is another file.
- **The database is chosen when you create the project.** Moving from SQLite to Postgres later is work for you.

## Real time

- **`defaultState` has to be written out in full.** It is copied to the browser, and an imported constant stops the build.
- **Changing it from the inside does not update the screens.** `this.state.list.push(x)` does not reach them; `this.state.list = [...this.state.list, x]` does.
- **`emit` in a room tells the others, and not the caller.** Use `{ includeSelf: true }` to include it.

## The framework

- **Changing the framework has a cost.** It is a package, and what you alter in it with `bun patch` [is valid for one version only](/docs/guias/atualizar#quando-nada-disso-serve). Plugins, `.env` and the page layouts cover what is usually needed.
- **Only the most recent version gets fixes.** There is no long-term support version.

## Maturity

FluxStack is maintained by a small team, has few apps in production and still changes between versions. What needs attention in each one is in the [changelog](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md). Security flaw or bug: [open an issue](https://github.com/FluxStackCore/FluxStack/issues).
