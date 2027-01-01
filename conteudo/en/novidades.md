---
titulo: What is new in 1.27
descricao: The framework left the project. A fix arrives with one command, and none of your files change.
---

Up to 1.26, creating a project copied the whole framework into it, in the `core/` folder. Getting a fix, even of a single line, was a merge into your files. In 1.27.0 the framework is the `fluxstack` package, in `node_modules`:

```bash sozinho
bun update fluxstack
```

That is all it takes to go from 1.27.0 to a 1.27.1. `package.json` and `bun.lock` change, and nothing else.

## What changes in the project

- **A new project is born without `core/`.** What stays is yours (`app/`, `config/`, `plugins/`, `tests/`) and a few files in the root. See [Project folders](/docs/referencia/pastas).
- **The imports are the same.** `@core/...` still works, and now points to the package.
- **The framework screens come in the package**: the router, the links, the images. One line per file stayed in `app/client/src/framework/`, so that `../framework/RscLink` keeps working.
- **So do the configuration fields.** The values stay in `.env`, and the settings of your project, in `config/`. See [Configuration](/docs/referencia/configuracao#a-sua-configuracao).
- **A new version, such as 1.28, still has its own command**, [`upgrade`](/docs/guias/atualizar#uma-versao-nova), because it may also change the files that are yours. If the package and the project are from versions that do not match, `dev` and `build` stop and say what to run.

## Already have a project?

`upgrade` removes the `core/` folder and connects the package, on a separate branch, from version 1.20 on. If you never touched `core/`, there should be nothing to resolve there. If you did, it shows what it was and [where to take it](/docs/guias/atualizar#se-voce-mudou-o-framework).

The step by step is in [Update FluxStack](/docs/guias/atualizar#da-1-26-para-a-1-27).

## Also changed

- **Faster build.** With Bun 1.4, a new project on Linux went from 6.8 to 3.8 seconds. With Bun 1.5, which was already fast at the heavy part, the gain is small.
- **Fewer ways to leak server code.** The build already refused a screen that imported server code. Now it also refuses when the one pointing to it is a web worker, a CSS file or `index.html`. See [the error](/docs/guias/problemas#codigo-do-servidor-no-navegador).
- **The server says when a package is missing.** If you deploy only the `dist/` folder, without Docker, you have to [install what it asks for](/docs/guias/publicar#so-a-pasta-dist-sem-docker). If one is missing, `/api/ready` answers 503 and the log gives the command.
- **`dev` restarts every time again.** With a page open, it sometimes stopped responding after a change on the server.
- **An import error shows the right line**, the one of the `import` that asks for what does not exist.
- **Every `.env.*` stays out of Git** in a new project, except `.env.example`.

## Real time

The real-time packages move to 0.14, and you get this without changing anything:

- **Two people on the same field of a room** end up seeing the same value. Before, whoever wrote last could be left with the other person's value on the screen.
- **Fewer messages.** An action that changes a `singleton` component several times sends a single update to each person, and a list equal to the one the browser already has does not travel again.
- **What the server refuses in a room goes back to what it was**, with the reason in `$error`.

For those who use [only the real time](/docs/guias/outros-servidores), with Express or Fastify:

- **Rooms across several servers**, with a Redis. It is experimental. [How to turn it on](/docs/guias/outros-servidores#varios-servidores).
- **Express:** with `app.use(live(app))`, the routes answer from there, and no longer from the end of the app. Put CORS, session and your own checks before that line.
- **Fastify:** CORS and cookies apply to the real-time routes, and `app.close()` finishes with people connected.

What needs attention when updating is in the [Live changelog](https://github.com/FluxStackCore/fluxstack-live/blob/main/CHANGELOG.md), in English.

## What was removed

Both had been announced in 1.26:

- **`make:component`**: now it is only [`make:live`](/docs/referencia/linha-de-comando#gerar-codigo).
- **A plugin that sends code to the browser as text** (`context.clientHooks.register`): that code becomes a module of the plugin, which the project imports. If you have one like that, `upgrade` gives the file and the line, and the [plugin guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/plugins-external.md#browser-code) shows the replacement.

The full list is in the [changelog](https://github.com/FluxStackCore/FluxStack/blob/main/CHANGELOG.md), and what the previous version brought, in [What arrived in 1.26](/docs/versao-1-26).
