---
titulo: Banco de dados
descricao: SQLite pronto para usar, mudanças de tabela e como ligar outro banco.
---

```bash sozinho
bunx create-fluxstack meu-app --db sqlite
```

O projeto já sai com contas, sessões e tarefas guardadas em `data/app.sqlite`. É o SQLite que vem no Bun: nada para instalar.

## Suas tabelas

Acrescente-as em `SCHEMA`, no arquivo `app/server/db/index.ts`. São criadas quando o servidor liga:

```ts app/server/db/index.ts mudar
 const SCHEMA = `
+  CREATE TABLE IF NOT EXISTS livros (
+    id INTEGER PRIMARY KEY,
+    titulo TEXT NOT NULL,
+    lido INTEGER NOT NULL DEFAULT 0
+  );
   CREATE TABLE IF NOT EXISTS users (
```

```ts app/server/livros.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Livro {
  id: number
  titulo: string
  lido: number
}

export const listarLivros = cached(async () => db().query<Livro, []>('SELECT * FROM livros ORDER BY titulo').all(), {
  key: 'livros',
  tags: ['livros'],
})

export async function guardarLivro(titulo: string) {
  db().query('INSERT INTO livros (titulo) VALUES (?)').run(titulo)
  await revalidateTag('livros')
}

/** Tudo ou nada: se uma linha falhar, nenhuma fica. */
export async function guardarVarios(titulos: string[]) {
  db().transaction(() => {
    for (const titulo of titulos) db().query('INSERT INTO livros (titulo) VALUES (?)').run(titulo)
  })()
  await revalidateTag('livros')
}
```

`db()` funciona em páginas, ações, rotas e Live Components. Passe os valores pelo `?`, e nunca juntando texto no SQL.

## Mudar uma tabela

`CREATE TABLE IF NOT EXISTS` não altera a que já existe. O FluxStack não traz um sistema de migrações; para poucos ajustes, este arquivo resolve:

```ts app/server/db/migrar.ts
import type { Database } from 'bun:sqlite'

/** Só acrescente no fim: a posição é a versão do banco. */
const MUDANCAS = [
  'ALTER TABLE livros ADD COLUMN autor TEXT',
  'CREATE INDEX livros_autor ON livros (autor)',
]

export function migrar(banco: Database) {
  banco
    .transaction(() => {
      const { user_version } = banco.query<{ user_version: number }, []>('PRAGMA user_version').get()!
      for (const mudanca of MUDANCAS.slice(user_version)) banco.exec(mudanca)
      banco.exec(`PRAGMA user_version = ${MUDANCAS.length}`)
    })
    .immediate()
}
```

```ts app/server/db/index.ts mudar
+import { migrar } from './migrar'
 import { mkdirSync } from 'node:fs'
...
   database.transaction(() => database.exec(SCHEMA)).immediate()
+  migrar(database)
```

Cada mudança roda uma vez. Faça uma cópia do arquivo antes de publicar uma que apaga dados.

## Cópia de segurança

Não copie `app.sqlite` com o servidor ligado: parte dos dados pode estar no arquivo ao lado, `-wal`. Peça a cópia ao próprio SQLite:

```bash
bun -e "new (require('bun:sqlite').Database)('data/app.sqlite').exec(\"VACUUM INTO 'copia.sqlite'\")"
```

## Outro banco

Para PostgreSQL, MySQL ou outro, use a biblioteca que preferir. Dois cuidados:

- **Uma conexão por processo.** Páginas e rotas têm cópias próprias dos módulos, então uma variável no topo do arquivo cria duas. Envolva com `processSingleton('nome', () => conexao)`, de `@core/utils/process-singleton`.
- **Contas e sessões.** Entregue as suas em `initAuth({ provider, sessionStore })`, no `app/server/index.ts`. Parta de `app/server/db/accounts.ts`, que você ganha criando um projeto com `--db sqlite`.

O passo a passo está no [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/database.md).

## Quando o SQLite basta

Ele serve um servidor, que é também o [limite do FluxStack](/docs/limites) hoje. Muitas leituras e escritas curtas vão bem. Se outra máquina precisa gravar nos mesmos dados, use um banco em rede.
