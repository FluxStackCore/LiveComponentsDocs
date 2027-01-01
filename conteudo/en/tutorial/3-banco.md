---
titulo: 3. Database
descricao: Create the Audience tables in a migration and read the events from SQLite.
---

A project created with `--db sqlite` already has the tables for accounts and sessions. Ours are missing.

## Create the tables

Each database change is a **migration**: a numbered `.sql` file. The first two come with the project, for the accounts. Ours is the third:

```sql app/server/db/migrations/0003_audience.sql
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  owner_id INTEGER NOT NULL REFERENCES users (id)
);

CREATE TABLE questions (
  id INTEGER PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events (id),
  author_id INTEGER NOT NULL REFERENCES users (id),
  text TEXT NOT NULL,
  answered INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE votes (
  question_id INTEGER NOT NULL REFERENCES questions (id),
  user_id INTEGER NOT NULL REFERENCES users (id),
  PRIMARY KEY (question_id, user_id)
);
```

There is no command to run: the server applies the files that have not run yet by itself. With `bun run dev` open, saving is enough.

The key of `votes` joins question and person: the database itself prevents voting twice.

> [!ATENCAO]
> Once applied, a file does not run again. To change columns later, create [another one](/docs/guias/banco#mudar-uma-tabela).

## Read from the database

Replace the handwritten list with queries:

```ts app/server/events.ts
import { db } from '@server/db'

export interface Event {
  id: number
  title: string
  owner: string
  ownerId: number
}

const EVENT = `SELECT events.id, title, users.name AS owner, owner_id AS ownerId
  FROM events JOIN users ON users.id = owner_id`

export const listEvents = () => db().query<Event, []>(`${EVENT} ORDER BY events.id DESC LIMIT 50`).all()

export const findEvent = (id: number) => db().query<Event, [number]>(`${EVENT} WHERE events.id = ?`).get(id)
```

The `?` receives the value separately. Never build SQL by joining text that came from someone.

The pages do not change: they were already calling these functions.

## Add a sample event

There is no form yet, so use a small program:

```ts scripts/example.ts
import { db } from '@server/db'

const owner = db()
  .query<{ id: number }, [string]>(
    `INSERT INTO users (name, email, password, created_at) VALUES ('Ana', 'ana@example.com', '-', ?) RETURNING id`,
  )
  .get(new Date().toISOString())

db().query("INSERT INTO events (title, owner_id) VALUES ('Monday class', ?)").run(owner?.id ?? 0)
console.log('Event created')
```

```bash
bun scripts/example.ts
```

Ana's account has no real password: nobody can sign in with it.

## Check it

- Reload the home page: it shows "Monday class with Ana".
- Stop the server and start it again: the event is still there.
