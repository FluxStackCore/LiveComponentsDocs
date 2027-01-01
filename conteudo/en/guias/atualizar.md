---
titulo: Update FluxStack
descricao: A fix takes one command and does not touch your files. A new version has another command, which merges the changes in a separate branch.
---

The framework is a package, `fluxstack`. The files in `app/` and `config/` are yours, and started from a template. That is why there are two commands:

| What came out | Command | Does it touch your files? |
| --- | --- | --- |
| A fix: from 1.27.0 to 1.27.1 | `bun update fluxstack` | No. Only `package.json` and `bun.lock` |
| A new version: from 1.27 to 1.28 | `upgrade`, [right below](#uma-versao-nova) | It may, in a separate branch |

`bun update` never jumps to a new version on its own: the project asks for the package with `~`, which accepts 1.27.1 and not 1.28. If the two still do not match, `bun run dev` and `bun run build` stop and tell you which command to run.

Does your project have a `core/` folder? Then it is from 1.26 or earlier: go to [From 1.26 to 1.27](#da-1-26-para-a-1-27).

## A new version

With everything committed:

```bash sozinho
bunx create-fluxstack@latest upgrade --dry-run
bunx create-fluxstack@latest upgrade
```

The first one only shows what would change. The second updates **in a new branch**, installs, checks the types, runs the tests and the build, and tells you how to accept it or give up. At the end, it lists what is left for **you** to do, with only what applies to your project.

It preserves:

- Your files, your changes, your dependencies and `bun.lock`.
- The examples you deleted, which stay deleted.
- `.env`, which is not touched. The command lists the new variables.

When both sides changed the same lines, it stops and lists the files. Resolve them as in any merge, run `git add`, and run the `--continue` it shows.

If the template files did not change between the two versions, it says so and does nothing.

## From 1.26 to 1.27

This is the last time an update touches the framework inside your project: the `core/` folder leaves, and the package takes its place. The commands are the same as above.

What happens in each place:

- **`core/`** leaves. `@core/...` still works in your code.
- **`app/client/src/framework/`**: each file that pages import is down to one line, which points to the package. `LivePage.tsx` and `LiveShell.tsx` are still yours.
- **`config/system/`**: each file only points to the package. `swagger.config.ts` is still yours.
- **`package.json`**: `fluxstack` comes in, the libraries that only it used go out, and the scripts now call `flux`.
- **`tsconfig.json` and `vite.config.ts`**: `@core` and the build plugins point to the package.

This site went through it. There were four conflicts, none of them in `core/`: the README we had rewritten, a comment in `LivePage.tsx`, a line of `.env.example`, and the list of routes, from which we had removed the sign-in ones.

### If you changed the framework

`upgrade` shows as a conflict each framework file you had changed, with the command that lists your change. Save it before deleting, and take it to a place that is yours:

| You had changed | Take it to |
| --- | --- |
| Header, footer, attributes of `<html>` | `pages/_layout.tsx` |
| The error screen or the not-found one | `pages/_error.tsx`, `pages/_not-found.tsx` |
| A default value in `config/system/` | `.env` |
| A new field in `config/system/` | A file of your own, `config/store.config.ts`. [How](/docs/referencia/configuracao#a-sua-configuracao) |
| What the server does at startup or on each request | A plugin in `plugins/`, with `.use()` in `app/server/index.ts` |
| A build option | `vite.config.ts` |

In `config/system/` and `framework/` files with conflicts, keep the new one: `git checkout --theirs -- <file>`.

> [!ATENCAO]
> If your `config/index.ts` swaps part of the framework's configuration for another, the framework no longer sees that swap, and **nothing fails**. The command warns you at the end. The value goes in `.env`.

### When none of this works

Bun can keep a change of yours to a package and apply it again on every install, in the Docker image too:

```bash sozinho
bun patch fluxstack
# change the files in node_modules/fluxstack
bun patch --commit node_modules/fluxstack
```

The change is stored in `patches/`, in your Git. Use it as a last resort: **it is only valid for the version it was made on**. While it exists, `bun update fluxstack` does not leave that version, and you go without the fixes. To redo it on a new version, follow [the commands in the repository](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/patterns/anti-patterns.md#never-modify-the-framework-in-node_modules).

Is there a missing option that more people could use? [Open an issue](https://github.com/FluxStackCore/FluxStack/issues).

### What the tests do not catch

The command ends with a list. Read it even if everything is green, because types, tests and the build all pass with these:

- A script of yours that calls `core/cli/index.ts` or `make:component`: use `bun run cli` and `make:live`.
- A file that **you** created in `core/`: it stays there, and should go to `app/` or `plugins/`.
- A `.use(...)` of yours that got lost while resolving a conflict.
- `.env.production` stored in Git: take it out with `git rm --cached .env.production` and replace the secrets it had.

## Give up

Until you merge the branch, nothing of yours is lost. The command shows, at the conflict and at the end, the lines that put everything back as it was:

```bash sozinho
git reset --hard
git switch main
git branch -D fluxstack-upgrade-1.27.0
bun install
```

Copy the ones on your screen, not these: they have the name of your branch and, when needed, one more line, which brings back what was in `core/` outside Git.

## Coming from 1.25 or earlier

The same command takes you straight to 1.27, with three more points from 1.26:

### The browser no longer writes without permission

This is the one that goes unnoticed: types, tests and the build stay green, and the field stops saving. In every Live Component where the screen writes, list the fields:

```ts app/server/live/LiveSignUp.ts
import { LiveComponent } from '@core/types/types'

export class LiveSignUp extends LiveComponent<typeof LiveSignUp.defaultState> {
  static componentName = 'LiveSignUp'
  static publicActions = ['send'] as const
  static updatableFields = ['name', 'email'] as const // $field and $set
  static mountFields = ['source'] as const // only the initialState of Live.use
  static defaultState = { name: '', email: '', source: '', sent: false }

  send() {
    this.state.sent = true
  }
}
```

Where only actions change the state, use `static updatableFields = [] as const`. The command lists each class that is missing it, with the fields your screens write, and `bun run dev` warns too, at startup.

### Variables that are gone

Delete `JWT_SECRET` and `APP_SESSION_SECRET` from `.env`: production no longer asks for them, and nothing depended on them. At startup, the server lists these and the others that were accepted with no effect. The secret that does matter is [`LIVE_STATE_SECRET`](/docs/guias/trocar-de-versao#as-duas-chaves).

### The header moved

`framework/RscNav.tsx` is now `components/SiteHeader.tsx`, a file of yours, and `pages/_layout.tsx` is what puts it on the screen. If you had changed the old one, the command shows the conflict and your change, for you to redo it in the new one.

## If it gets the version wrong

In a project from 1.27 onwards, the template version is in `package.json`, in `"fluxstack": { "template": "1.27.0" }`. Do not change it by hand. In older ones, it reads `core/utils/version.ts` and checks against the files, because up to 1.23.0 the build replaced that number with **your app's**. If it still gets it wrong, say which one you started from:

```bash sozinho
bunx create-fluxstack@latest upgrade --from 1.20.1 --dry-run
```

Not sure which one it was? Try the ones close to the date the project was created, and keep the one with the fewest conflicts.

## From SPA to server pages

The command keeps the project's mode. To move from SPA to server pages after updating, put `RSC_ENABLED=true` in `.env` and run `bun run dev`: it lists each route in `App.tsx` that has no page yet, with the file to create. When the list is gone, delete `App.tsx` and `main.tsx`. The [step-by-step guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/reference/routing.md#de-spa-para-páginas-no-servidor) (in Portuguese) shows what replaces each React Router function.

## Security vulnerabilities

Once a day, `bun run dev` and `bun run build` ask npm whether the dependencies have known vulnerabilities, and say what to update. Only the name and version of public packages leave your machine. `SECURITY_CHECK=false` turns it off.
