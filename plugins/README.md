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
This keeps dev and production builds identical and makes the list of
enabled plugins auditable in one file.

## 🛠️ CLI scaffolding

```bash
bun run cli make:plugin my-plugin                    # basic
bun run cli make:plugin my-plugin --template full    # server + client
bun run cli make:plugin my-plugin --template server  # server only
```

The generator does not edit `app/server/index.ts` — import and `.use()`
the new plugin yourself.

## 🔌 Writing a plugin

A plugin is a **plain object** implementing `Plugin` from `@fluxstack/plugin-kit`
(the class-based form is deprecated):

```typescript
// plugins/my-plugin/index.ts
import type { Plugin, PluginContext, RequestContext, ErrorContext } from "@fluxstack/plugin-kit"

export const myPlugin: Plugin = {
  name: 'my-plugin',
  version: '1.0.0',

  // Once during framework.start(): init resources, mount routes via ctx.app, etc.
  setup: async (ctx: PluginContext) => {
    ctx.logger.info('[my-plugin] initialized')
  },

  // Before routing. Set ctx.handled = true + ctx.response to short-circuit.
  onBeforeRoute: async (ctx: RequestContext) => {
    if (ctx.path.startsWith('/api/protected') && !ctx.headers['authorization']) {
      ctx.handled = true
      ctx.response = new Response('Unauthorized', { status: 401 })
    }
  },

  onError: async (ctx: ErrorContext) => {
    console.error('[my-plugin] handler failed:', ctx.error.message)
  },
}

export default myPlugin
```

## 💡 Common hook choices

| You want to... | Use this hook |
|---|---|
| Initialize shared state / mount routes | `setup` |
| Intercept incoming requests | `onRequest` or `onBeforeRoute` |
| Inspect or transform responses | `onBeforeResponse` or `onResponse` |
| Validate requests (auth, CSRF, etc.) | `onRequestValidation` |
| Handle uncaught handler errors | `onError` |
| Run code at server startup | `onServerStart` |

Full hook reference: https://github.com/FluxStackCore/FluxStack/blob/main/specs/03-plugin-system.md
