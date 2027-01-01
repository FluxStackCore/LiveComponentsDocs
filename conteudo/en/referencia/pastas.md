---
titulo: Project folders
descricao: What is in each folder of the project. The framework is not in them: it is a package.
---

```text
my-app/
├── app/
│   ├── client/
│   │   ├── public/          files served from the root of the site
│   │   └── src/
│   │       ├── pages/       one page per file
│   │       ├── live/        real-time screens
│   │       ├── components/  the site header and your components
│   │       ├── hooks/       useSessionUser and your own
│   │       ├── lib/         eden-api, the typed API client
│   │       ├── framework/   real-time layout and shortcuts
│   │       └── index.css    Tailwind and your CSS
│   ├── server/
│   │   ├── index.ts         connects the plugins and the server
│   │   ├── routes/          API routes
│   │   ├── live/            Live Components, and rooms in live/rooms/
│   │   ├── jobs/            background jobs
│   │   ├── auth/            login and accounts
│   │   ├── cache/           cache
│   │   ├── db/              database, with --db; the tables in db/migrations/
│   │   ├── ready.ts         what /api/ready checks
│   │   └── proxy.ts         request rules, if you create it
│   └── shared/              what both sides use
├── config/                  settings, read from .env
├── plugins/                 your plugins
├── tests/                   tests
├── package.json             dependencies, with the fluxstack package
├── vite.config.ts           build options
└── Dockerfile               the production image
```

## What is yours

Everything above, including the header, in `components/SiteHeader.tsx`, and the sign-in screens.

In two folders, most files have a single line, which points to the framework. They exist to keep your imports short, and there is nothing to change in them:

- **`app/client/src/framework/`.** The exceptions are `LivePage.tsx` and `LiveShell.tsx`, the layout of the pages with real time: they are yours, change them freely.
- **`config/system/`.** The exception is `swagger.config.ts`, with the texts of `/swagger`. The settings of your project go [in `config/`](/docs/referencia/configuracao#a-sua-configuracao).

## What belongs to the framework

The `fluxstack` package, in `node_modules/fluxstack/`. It is readable TypeScript, not compiled: "go to definition", in your editor, opens the right file. Read it to understand, but do not edit it: the next install undoes the change. Need different behavior? See [where to take it](/docs/guias/atualizar#se-voce-mudou-o-framework).

## Import shortcuts

| Shortcut | Folder |
| --- | --- |
| `@server/` | `app/server/` |
| `@client/` | `app/client/` |
| `@shared/` | `app/shared/` |
| `@config` | `config/` |
| `@core/` | `node_modules/fluxstack/` |
| `@/` | The root of the project |

## Outside Git

Every `.env`, except `.env.example`; `data/` (the database), `uploads/`, `dist/`, `logs/` and `.fluxstack/`, with what the framework generates: the list of components and the list of addresses.
