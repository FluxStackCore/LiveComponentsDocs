---
titulo: Banco de dados
descricao: SQLite sem instalar nada, tabelas em migrações e cópia de segurança.
---

Você escolhe o banco ao criar o projeto:

| Ao criar | Contas, sessões e tarefas ficam | Para quê |
| --- | --- | --- |
| Sem `--db` | Na memória, e somem ao reiniciar | Experimentar |
| `--db sqlite` | Num arquivo, `data/app.sqlite` | Um servidor só |
| `--db postgres` | No [Postgres](/docs/guias/postgres) de `DATABASE_URL` | Um banco que a plataforma cuida, ou mais de um servidor |

```bash sozinho
bunx create-fluxstack meu-app --db sqlite
```

É o SQLite que vem no Bun: nada para instalar. O resto desta página é sobre ele. As migrações são iguais nos dois.

## Suas tabelas

Cada mudança no banco é um arquivo `.sql` numerado em `app/server/db/migrations/`. Os dois primeiros já vêm, com as contas. O seu é o próximo:

```sql app/server/db/migrations/0003_livros.sql
CREATE TABLE livros (
  id INTEGER PRIMARY KEY,
  titulo TEXT NOT NULL,
  lido INTEGER NOT NULL DEFAULT 0
);
```

Não há comando para rodar. O servidor aplica, ao ligar, os arquivos que ainda não rodaram, na ordem do nome. Com o `bun run dev` aberto, salvar o arquivo já basta.

## Ler e gravar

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

É outro arquivo:

```sql app/server/db/migrations/0004_autor.sql
ALTER TABLE livros ADD COLUMN autor TEXT;
CREATE INDEX livros_autor ON livros (autor);
```

- **Um arquivo é uma transação.** Com erro, nada dele fica, o servidor não liga e a mensagem diz qual foi. Por isso ele não pode ter `BEGIN` nem `COMMIT`.
- **Arquivo aplicado não se edita.** Ele não roda de novo. O conserto é outro arquivo; não há "desfazer".
- **Vários servidores ligando juntos** aplicam uma vez só: um faz, os outros esperam.
- **Em produção** não muda nada: o build leva a pasta junto.

O SQLite não sabe mudar o tipo de uma coluna nem tirar um `NOT NULL`. Nesses casos, recrie a tabela no mesmo arquivo: a receita está no [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/database.md#mudar-ou-tirar-uma-coluna).

Antes de publicar uma mudança grande, prove com os dados de verdade. Ligue o servidor numa cópia do banco:

```bash sozinho
SQLITE_FILE=copia.sqlite bun run dev
```

## Cópia de segurança

Não copie `app.sqlite` com o servidor ligado: as gravações recentes ficam no arquivo ao lado, `-wal`. Peça a cópia ao próprio SQLite:

```ts scripts/copia.ts
import { Database } from 'bun:sqlite'

const copia = `copia-${new Date().toISOString().slice(0, 10)}.sqlite`
const banco = new Database('data/app.sqlite', { readonly: true })
banco.exec('PRAGMA busy_timeout = 5000')
banco.query('VACUUM INTO ?').run(copia) // o arquivo não pode existir ainda
banco.close()
console.log(`Cópia em ${copia}`)
```

```bash sozinho
bun scripts/copia.ts
```

O servidor continua gravando enquanto a cópia é feita. Para restaurar: pare o servidor, ponha a cópia no lugar de `data/app.sqlite` e apague os arquivos `-wal` e `-shm`.

## Consultas com tipos

O framework não traz ORM. Se quiser um, o [Drizzle](https://orm.drizzle.team) roda sobre a conexão que o projeto já tem, e as migrações que ele gera entram na mesma pasta: [passo a passo](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/resources/database.md#drizzle-opcional), testado com SQLite.

## Outro banco

Para MySQL ou outro, use a biblioteca que preferir. Dois cuidados:

- **Uma conexão por processo.** Páginas e rotas têm cópias próprias dos módulos, então uma variável no topo do arquivo cria duas. Envolva com `processSingleton('nome', () => conexao)`, de `@core/utils/process-singleton`.
- **Contas e sessões.** Entregue as suas em `initAuth({ provider, sessionStore })`, no `app/server/index.ts`. Parta de `app/server/db/accounts.ts`.

## Quando o SQLite basta

Ele serve um servidor, que é também o que o FluxStack [suporta](/docs/limites) hoje. Muitas leituras e escritas curtas vão bem. Se outra máquina precisa gravar nos mesmos dados, use o [Postgres](/docs/guias/postgres).
