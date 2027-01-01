---
titulo: 3. Banco de dados
descricao: Criar as tabelas do Plateia numa migração e ler os eventos do SQLite.
---

O projeto criado com `--db sqlite` já tem as tabelas de contas e sessões. Faltam as nossas.

## Criar as tabelas

Cada mudança no banco é uma **migração**: um arquivo `.sql` numerado. Os dois primeiros já vêm, com as contas. O nosso é o terceiro:

```sql app/server/db/migrations/0003_plateia.sql
CREATE TABLE eventos (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  dono_id INTEGER NOT NULL REFERENCES users (id)
);

CREATE TABLE perguntas (
  id INTEGER PRIMARY KEY,
  evento_id INTEGER NOT NULL REFERENCES eventos (id),
  autor_id INTEGER NOT NULL REFERENCES users (id),
  texto TEXT NOT NULL,
  respondida INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE votos (
  pergunta_id INTEGER NOT NULL REFERENCES perguntas (id),
  pessoa_id INTEGER NOT NULL REFERENCES users (id),
  PRIMARY KEY (pergunta_id, pessoa_id)
);
```

Não há comando para rodar: o servidor aplica sozinho os arquivos que ainda não rodaram. Com o `bun run dev` aberto, salvar já basta.

A chave de `votos` junta pergunta e pessoa: o próprio banco impede votar duas vezes.

> [!ATENCAO]
> Depois de aplicado, um arquivo não roda de novo. Para mudar colunas depois, crie [outro](/docs/guias/banco#mudar-uma-tabela).

## Ler do banco

Troque a lista escrita à mão por consultas:

```ts app/server/eventos.ts
import { db } from '@server/db'

export interface Evento {
  id: number
  titulo: string
  dono: string
  donoId: number
}

const EVENTO = `SELECT eventos.id, titulo, users.name AS dono, dono_id AS donoId
  FROM eventos JOIN users ON users.id = dono_id`

export const listarEventos = () => db().query<Evento, []>(`${EVENTO} ORDER BY eventos.id DESC LIMIT 50`).all()

export const buscarEvento = (id: number) => db().query<Evento, [number]>(`${EVENTO} WHERE eventos.id = ?`).get(id)
```

O `?` recebe o valor à parte. Nunca monte SQL juntando texto que veio de alguém.

As páginas não mudam: elas já chamavam essas funções.

## Pôr um evento de exemplo

Ainda não há formulário, então use um pequeno programa:

```ts scripts/exemplo.ts
import { db } from '@server/db'

const dono = db()
  .query<{ id: number }, [string]>(
    `INSERT INTO users (name, email, password, created_at) VALUES ('Ana', 'ana@exemplo.com', '-', ?) RETURNING id`,
  )
  .get(new Date().toISOString())

db().query("INSERT INTO eventos (titulo, dono_id) VALUES ('Aula de segunda', ?)").run(dono?.id ?? 0)
console.log('Evento criado')
```

```bash
bun scripts/exemplo.ts
```

A conta da Ana não tem senha de verdade: ninguém consegue entrar com ela.

## Confira

- Recarregue a página inicial: ela mostra "Aula de segunda com Ana".
- Pare o servidor e ligue de novo: o evento continua lá.
