---
titulo: Common problems
descricao: The message you got, the reason, and what to do.
---

The framework writes many of its messages in Portuguese. Here they appear as they come out, with the translation.

## At startup

### "EADDRINUSE", or port in use

There is another server on the port. Close it, or use another port: `bun run dev --port 4000`. When running two projects together, change the Vite port too, with `VITE_PORT`.

### "O pacote fluxstack instalado é o ..., e os arquivos deste projeto são da ...: não funcionam juntos"

"The installed fluxstack package is ..., and the files of this project are from ...: they do not work together." The package changed version without the project files, or the other way round. The message gives the commands: one takes the project to the new version, the other brings the package back to the project's. See [the two ways to update](/docs/guias/atualizar).

### "make:component saiu na 1.27.0"

"make:component was removed in 1.27.0." Use `make:live`, with the same options.

### A migration with an error

The server does not start, and the message says which file. Nothing from it stayed in the database: fix it and start again. If the file **had already been applied** before, editing it does not help: write [another one](/docs/guias/banco#mudar-uma-tabela).

### Warnings in production

None of them stops the server from starting. Missing `LIVE_STATE_SECRET` or `RSC_ACTIONS_KEY`: see [the two keys](/docs/guias/trocar-de-versao#as-duas-chaves). Forgot password with no way to send e-mail: see [Send the e-mail](/docs/guias/contas#mandar-o-e-mail). A variable that changes nothing: delete it from `.env`.

## In the build

### "Código do servidor no navegador"

"Server code in the browser." A `'use client'` file imported a value from `app/server/`, from `config/` or from a Bun module. That code would go to every visitor. The same applies to a web worker, a CSS `url(...)` or an `index.html` that points there. Choose:

- Is it just a type? `import type { Product } from '@server/products'`.
- Is it a constant used on both sides? Move it to `app/shared/`.
- Is it data? Read it in the page and pass it as a prop.

### "usa useState, que só funciona no navegador"

"Uses useState, which only works in the browser." The file is running as a server component. Start it with `'use client'`.

### "defaultState cannot be sent to the browser"

The initial state of a Live Component is copied to the browser, so it must be written out in full, with no imported constant and no function. Fill in whatever is computed in `onMount()`.

### A link to a page that does not exist

The address in `<RscLink>` has no file in `pages/`. Check the spelling. If it is only known at run time, use `address as Href`, from `@core/utils/href`. Right after creating the page, save it with `bun run dev` running: that is what rebuilds the list.

## On pages

### `currentUser()` throws an error

The page is cached and the same for everyone. Declare `export const cache = false`. See [Data and cache](/docs/guias/dados-e-cache#pagina-de-cada-pessoa).

### I changed the data and the page did not change

An `await revalidateTag(...)` with the same tag as the `cached` is missing. If you wrote from outside the server, with a script, it has no way to know: restart it, or use `revalidate` with a lifetime.

## In real time

### The action does nothing, or is refused

- Is its name in `publicActions`?
- Did the button wait for `$ready`?

### The field does not save, or goes back to what it was

Its name is missing from `static updatableFields`. For the `initialState` of `Live.use`, it is `static mountFields`. In development, the screen and the terminal show the line to write; in production, the browser receives `PROPERTY_REJECTED`.

### I changed a list and the screen did not change

`push` and changes inside the list tell nobody. Replace the list: `this.state.items = [...this.state.items, item]`.

### The others see it, and the person who clicked does not

`this.$room(...).emit()` tells everyone **except** whoever called it. Use `{ includeSelf: true }`, or emit from inside the room.

### It works locally, and does not connect on the server

The proxy is holding back the responses. See the configuration in [Deploy](/docs/guias/publicar#o-proxy-na-frente).

## In the API

### 400 with `CSRF_TOKEN_MISSING`

Every request that writes needs the token. In the browser, `fetch` already sends it. From outside, see [Who can call it](/docs/guias/api#quem-pode-chamar).

### 403 on `/api/metrics`, `/api/jobs` or `/api/rooms`

In production they are closed until you set `MONITORING_TOKEN` or `LIVE_API_TOKEN`.

### 404 on `/swagger`

In production the API documentation is off. `SWAGGER_ENABLED=true` turns it on.

## On the server

### Sign-in works locally, and not on the server

In production the cookie only works over HTTPS, except on `localhost`. Put HTTPS in front and set `TRUST_PROXY=true`.

### The container is `unhealthy`

It asks `/api/ready`. A check failed, and the reason is in the log: usually the database, or a volume that user 1001 cannot write to. If the response has `"pacotes": "failed"` (packages), you still need to [install what `dist/` asks for](/docs/guias/publicar#so-a-pasta-dist-sem-docker).

Not here? [Open an issue](https://github.com/FluxStackCore/FluxStack/issues) with the whole message and the version.
