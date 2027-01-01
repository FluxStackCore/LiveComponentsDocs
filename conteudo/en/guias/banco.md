---
titulo: Database
descricao: SQLite with nothing to install, tables in migrations, and backups.
---

You choose the database when you create the project:

| When creating | Accounts, sessions and jobs live | What for |
| --- | --- | --- |
| Without `--db` | In memory, and are gone after a restart | Trying things out |
| `--db sqlite` | In a file, `data/app.sqlite` | A single server |
| `--db postgres` | In the [Postgres](/docs/guias/postgres) at `DATABASE_URL` | A database your platform looks after, or more than one server |

```bash sozinho
bunx create-fluxstack my-app --db sqlite
```

It is the SQLite built into Bun: nothing to install. The rest of this page is about it. Migrations work the same in both.

## Your tables

Each change to the database is a numbered `.sql` file in `app/server/db/migrations/`. The first two come with the project, for the accounts. Yours is the next one:

```sql app/server/db/migrations/0003_books.sql
CREATE TABLE books (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0
);
```

There is no command to run. At startup, the server applies the files that have not run yet, in name order. With `bun run dev` open, saving the file is enough.

## Read and write

```ts app/server/books.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Book {
  id: number
  title: string
  read: number
}

export const listBooks = cached(async () => db().query<Book, []>('SELECT * FROM books ORDER BY title').all(), {
  key: 'books',
  tags: ['books'],
})

export async function saveBook(title: string) {
  db().query('INSERT INTO books (title) VALUES (?)').run(title)
  await revalidateTag('books')
}

/** All or nothing: if one row fails, none stays. */
export async function saveMany(titles: string[]) {
  db().transaction(() => {
    for (const title of titles) db().query('INSERT INTO books (title) VALUES (?)').run(title)
  })()
  await revalidateTag('books')
}
```

`db()` works in pages, actions, routes and Live Components. Pass values through `?`, and never by joining text into the SQL.

## Change a table

That is another file:

```sql app/server/db/migrations/0004_author.sql
ALTER TABLE books ADD COLUMN author TEXT;
CREATE INDEX books_author ON books (author);
```

- **One file is one transaction.** If it fails, nothing from it stays, the server does not start, and the message says which file it was. That is why it cannot contain `BEGIN` or `COMMIT`.
- **Do not edit an applied file.** It does not run again. The fix is another file; there is no "undo".
- **Several servers starting together** apply it only once: one does it, the others wait.
- **In production** nothing changes: the build takes the folder along.

SQLite cannot change a column's type or drop a `NOT NULL`. In those cases, recreate the table in the same file: the recipe is in the [repository guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/database.md#mudar-ou-tirar-uma-coluna) (in Portuguese).

Before deploying a big change, try it on the real data. Start the server on a copy of the database:

```bash sozinho
SQLITE_FILE=copy.sqlite bun run dev
```

## Backup

Do not copy `app.sqlite` while the server is running: recent writes are in the file next to it, `-wal`. Ask SQLite itself for the copy:

```ts scripts/backup.ts
import { Database } from 'bun:sqlite'

const copy = `backup-${new Date().toISOString().slice(0, 10)}.sqlite`
const database = new Database('data/app.sqlite', { readonly: true })
database.exec('PRAGMA busy_timeout = 5000')
database.query('VACUUM INTO ?').run(copy) // the file must not exist yet
database.close()
console.log(`Backup in ${copy}`)
```

```bash sozinho
bun scripts/backup.ts
```

The server keeps writing while the copy is made. To restore: stop the server, put the copy in place of `data/app.sqlite`, and delete the `-wal` and `-shm` files.

## Typed queries

The framework does not come with an ORM. If you want one, [Drizzle](https://orm.drizzle.team) runs on the connection the project already has, and the migrations it generates go in the same folder: [step-by-step guide](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/database.md#drizzle-opcional) (in Portuguese), tested with SQLite.

## Another database

For MySQL or another one, use the library you prefer. Two things to watch:

- **One connection per process.** Pages and routes have their own copies of the modules, so a variable at the top of the file creates two. Wrap it with `processSingleton('name', () => connection)`, from `@core/utils/process-singleton`.
- **Accounts and sessions.** Provide your own in `initAuth({ provider, sessionStore })`, in `app/server/index.ts`. Start from `app/server/db/accounts.ts`.

## When SQLite is enough

It serves one server, which is also what FluxStack [supports](/docs/limites) today. Many reads and short writes do well. If another machine needs to write to the same data, use [Postgres](/docs/guias/postgres).
