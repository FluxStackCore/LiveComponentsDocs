---
titulo: Command line
descricao: The everyday commands, the generators and their options.
---

## In the project

| Command | What it does |
| --- | --- |
| `bun run dev` | Everything at `http://localhost:3000`, reloading when you save |
| `bun run dev:backend` | Only the server |
| `bun run dev:frontend` | Only Vite, on port 5173 |
| `bun run build` | Production build, in `dist/` |
| `bun run start` | Starts the build |
| `bun test` | Tests |
| `bunx tsc --noEmit` | Checks the types |
| `bun run lint` | Looks for problems in the code |
| `bun run format` | Fixes the formatting |
| `bun run cli help` | Lists the other commands |

`bun run dev --port 4000` changes the port. After any CLI command, `--help` shows the options.

## Create a project

```bash sozinho
bunx create-fluxstack my-app
```

| Option | What it does |
| --- | --- |
| `--mode ssr` or `--mode spa` | Pages on the server (default) or SPA. Without it, the terminal asks |
| `--db sqlite` | Keeps accounts, sessions and jobs [in a file](/docs/guias/banco) |
| `--db postgres` | Keeps them in the [Postgres](/docs/guias/postgres) at `DATABASE_URL` |
| `--empty` | Without the examples: the home page, the login API and the health routes |
| `--no-install` | Does not install the dependencies |
| `--no-git` | Does not create the repository |

The options combine: `--empty --db sqlite`. Use `.` as the name to create it in the current folder.

## Generate code

```bash
bun run make:live Scoreboard --type=counter
bun run cli generate route order
bun run cli generate component Card
bun run cli generate component AboutUs --template page
bun run cli generate controller payment --dry-run
```

| Command | What it creates |
| --- | --- |
| `make:live Name` | Live Component: the class and the screen. `--type` is `basic`, `counter`, `form` or `chat`. The old name, `make:component`, was removed in 1.27 |
| `cli generate route name` | A route in `app/server/routes/`. You still have to register it with `.use()` |
| `cli generate component Name` | An ordinary React component. With `--template page`, a page |
| `cli generate controller name` | The rules, in four files: controller, service, repository and schema |
| `cli generate service name` | The same, without the controller: service, repository and schema |
| `cli make:plugin name` | A plugin in `plugins/` |

`--force` overwrites, in all of them. `--dry-run` shows the files without writing them, and only exists in `cli generate`.

## Accounts and database

| Command | What it does |
| --- | --- |
| `bun run cli make:admin email` | Creates the [first administrator](/docs/guias/contas#o-primeiro-administrador), or gives the role to an account |
| `bun run db:up` | Starts the development Postgres, in a `--db postgres` project |

Migrations have no command: they run when the server starts.

## Plugins

| Command | What it does |
| --- | --- |
| `bun run cli plugin:add name` | Checks, installs and allows a plugin from npm |
| `bun run cli plugin:list` | Lists the plugins |
| `bun run cli plugin:remove name` | Takes it off the list and uninstalls it |

## Update

| Command | What it does |
| --- | --- |
| `bun update fluxstack` | Brings a fix, such as 1.27.1. Does not touch your files |
| `bun run cli upgrade --dry-run` | Shows what a new version, such as 1.28, would change |
| `bun run cli upgrade` | Moves to it, on a new branch |
| `bun run cli upgrade --continue` | Carries on after you resolve conflicts |

In a project from 1.24 or earlier, use `bunx create-fluxstack@latest upgrade`. See [Update FluxStack](/docs/guias/atualizar).
