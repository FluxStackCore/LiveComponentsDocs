---
titulo: 1. Create the project
descricao: What we are going to build, the first server running and a walk through the folders.
---

In this tutorial you build **Audience**: whoever gives a class or a talk creates an event, and the people watching send questions from their phones. Questions show up right away for everyone, and the most voted ones rise to the top.

By the end it will have login, a database, real time, permissions and tests, and it will be ready to go live. There are eight short chapters, and each one ends with something to check on the screen.

> [!NOTA]
> It helps to have seen React and TypeScript before. You do not need to know Bun, Elysia or Next.js.

## Install Bun

FluxStack runs on [Bun](https://bun.sh/docs/installation), version 1.2 or newer. Check yours:

```bash
bun --version
```

## Create the project

```bash
bunx create-fluxstack audience --db sqlite
cd audience
bun run dev
```

`--db sqlite` keeps accounts and sessions in a file, `data/app.sqlite`. There is nothing to install: SQLite already comes with Bun. There is also [`--db postgres`](/docs/guias/postgres).

If the terminal asks how to render pages, choose **SSR**. Open `http://localhost:3000`: it is the sample app, with counters, chat and login.

## Remove the examples

The examples are good to look around, but we will start from scratch. Stop the server with `Ctrl+C` and delete them:

```bash
bun exec "cd app/client/src/pages && rm -rf blog ApiTestPage.tsx HomePage.tsx api-test.tsx auth.tsx counter.tsx form.tsx ping-pong.tsx room-chat.tsx shared-counter.tsx sobre.tsx"
bun exec "cd app && rm -rf client/src/live client/src/components/Welcome.tsx client/src/App.tsx client/src/main.tsx server/live && mkdir server/live"
bun exec "rm tests/blog.test.ts"
```

`bun exec` runs simple commands the same way on Windows, macOS and Linux.

`App.tsx` and `main.tsx` are only for projects created as an SPA. The `pages/entrar` and `pages/conta` folders, with the sign-in and account screens, stay: we will use them in chapter 4. That is why we did not create the project with `--empty`, which removes the sign-in screens too. These screens come in Portuguese, and they are yours to edit.

After signing in, the sample app takes people to the blog, which we just removed. TypeScript even complains: a link to a page that does not exist is an error. Change both destinations:

```ts app/client/src/pages/entrar/actions.ts mudar
   const result = await login(input.data)
-  if (result.ok) redirect('/blog')
+  if (result.ok) redirect('/')
...
     if (canSendEmails()) after(() => requestEmailVerification(result.user))
-    redirect('/blog')
+    redirect('/')
```

Replace the home page:

```tsx app/client/src/pages/index.tsx
export const title = 'Audience'
export const nav = 'Home'

export default function Home() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Audience</h1>
      <p className="mt-2 text-gray-400">Live questions for classes and talks.</p>
    </div>
  )
}
```

Start it again:

```bash
bun run dev
```

## Where things live

| Folder | What is in it |
| --- | --- |
| `app/client/src/pages/` | The pages. Each file is an address |
| `app/client/src/live/` | The real-time screens |
| `app/server/` | API routes, login, database and the real-time classes |
| `config/` | The settings, read from `.env` and checked at startup |
| `tests/` | The tests |

The framework is not among them: it is the `fluxstack` package, in `node_modules`, and it [updates like any other](/docs/guias/atualizar). It ships as TypeScript, not compiled. When something surprises you, "go to definition" in your editor shows the answer.

## Check it

- `http://localhost:3000` shows the title Audience.
- The top menu has only **Home**, plus the **Entrar** (sign in) link.
- Change the text of the page and save: the screen updates by itself.
