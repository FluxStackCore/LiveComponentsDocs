# Plugins

This folder is where your **custom project-local plugins** live.
External npm plugins (e.g. `@fluxstack/plugin-csrf-protection`) are
installed via `bun add` and imported from `node_modules` instead.

## ⚡ How plugins are loaded

FluxStack uses **explicit static registration**. Every plugin must be
imported and passed to `framework.use()` in `app/server/index.ts`:

```typescript
// app/server/index.ts
import { FluxStackFramework } from "@core/server"
import { swaggerPlugin } from "@core/plugins/built-in/swagger"
import { myPlugin } from "../../plugins/my-plugin"

const framework = new FluxStackFramework()
  .use(swaggerPlugin)
  .use(myPlugin)
```

There is **no auto-discovery**. A plugin file sitting in this folder
is not loaded unless something explicitly imports and registers it.
This is intentional — it makes the dev and production builds behave
identically (bundlers can tree-shake and include plugin code only
when it's statically referenced) and makes the list of enabled
plugins auditable in one file.

## 📖 Full documentation

- `LLMD/resources/plugins-external.md` — plugin authoring guide
- `LLMD/reference/plugin-hooks.md` — every hook and its signature

## 🛠️ CLI scaffolding

Generate a new plugin skeleton:

```bash
bun run cli make:plugin my-plugin                    # basic
bun run cli make:plugin my-plugin --template full    # server + client
bun run cli make:plugin my-plugin --template server  # server only
```

After running `make:plugin`, the CLI will print instructions
telling you to import and `.use()` the new plugin in
`app/server/index.ts`. Do that step — the generator does not
auto-edit your server file.

## 📁 Plugin layout

```
plugins/
└── my-plugin/
    ├── index.ts          # Plugin object (with setup + optional hooks)
    ├── config/           # Optional: per-plugin declarative config
    │   └── index.ts
    ├── server/           # Optional: server-side services
    └── client/           # Optional: client-side code
```

A plugin's identity lives in its exported object, not in a separate
metadata file. No `plugin.json` is needed (or read).

## 🔌 Writing a plugin

A plugin is a **plain object** implementing the `Plugin` interface
from `@fluxstack/plugin-kit`:

```typescript
// plugins/my-plugin/index.ts
import type { Plugin, PluginContext, RequestContext, ErrorContext } from "@fluxstack/plugin-kit"

export const myPlugin: Plugin = {
  name: 'my-plugin',
  version: '1.0.0',
  description: 'Example plugin that logs requests',

  // Called once during framework.start(). Use this to initialize
  // resources, mount Elysia routes via ctx.app, register
  // client-side JS hooks via ctx.clientHooks, etc.
  setup: async (ctx: PluginContext) => {
    ctx.logger.info('[my-plugin] initialized')
  },

  // Fires before every request is routed. Read ctx.path / ctx.method
  // / ctx.headers. Set ctx.handled = true and ctx.response to
  // short-circuit the pipeline.
  onBeforeRoute: async (ctx: RequestContext) => {
    if (ctx.path.startsWith('/api/protected')) {
      const token = ctx.headers['authorization']
      if (!token) {
        ctx.handled = true
        ctx.response = new Response('Unauthorized', { status: 401 })
      }
    }
  },

  // Fires if a route handler throws.
  onError: async (ctx: ErrorContext) => {
    console.error('[my-plugin] handler failed:', ctx.error.message)
  },
}

export default myPlugin
```

Then register it in `app/server/index.ts`:

```typescript
import { myPlugin } from '../../plugins/my-plugin'

framework.use(myPlugin)
```

## ❌ Plugin as class — DON'T

The old class-based pattern (`export class MyPlugin implements Plugin`)
is deprecated. All new plugins should be plain object literals. The
built-in plugins and `@fluxstack/plugin-csrf-protection` are all
objects, and they're the canonical reference.

## 💡 Common hook choices

| You want to... | Use this hook |
|---|---|
| Initialize shared state / mount routes | `setup` |
| Intercept incoming requests | `onRequest` or `onBeforeRoute` |
| Inspect or transform responses | `onBeforeResponse` or `onResponse` |
| Validate requests (auth, CSRF, etc.) | `onRequestValidation` |
| Handle uncaught handler errors | `onError` |
| Run code at server startup | `onServerStart` |

See `@fluxstack/plugin-csrf-protection` for a real-world example
that uses `setup` (to mount `GET /api/__csrf`) and
`onRequestValidation` (to reject mutating requests without a token).
