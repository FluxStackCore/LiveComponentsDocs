---
titulo: 7. Testes e build
descricao: Testar as regras do app e gerar a versão de produção.
---

## Testar as regras

`bun test` usa um banco novo, na memória. Seus dados de verdade não são tocados.

```ts tests/perguntas.test.ts
import { beforeAll, expect, it } from 'bun:test'
import { SqliteUserProvider } from '@server/db/accounts'
import { criarEvento } from '@server/eventos'
import { alternarRespondida, alternarVoto, criarPergunta, listarPerguntas } from '@server/perguntas'

let pessoa = 0
let evento = 0

beforeAll(async () => {
  const conta = await new SqliteUserProvider().createUser({ name: 'Ana', email: 'ana@teste.com', password: 'segredo' })
  pessoa = conta.getAuthId()
  evento = await criarEvento('Aula', pessoa)
  await criarPergunta(evento, pessoa, 'Primeira?')
  await criarPergunta(evento, pessoa, 'Segunda?')
})

const textos = async () => (await listarPerguntas(evento)).map(({ texto }) => texto)

it('a mais votada sobe, e votar de novo tira o voto', async () => {
  const [, segunda] = await listarPerguntas(evento)
  await alternarVoto(evento, segunda!.id, pessoa)
  expect(await textos()).toEqual(['Segunda?', 'Primeira?'])
  await alternarVoto(evento, segunda!.id, pessoa)
  expect(await textos()).toEqual(['Primeira?', 'Segunda?'])
})

it('a respondida vai para o fim', async () => {
  const [primeira] = await listarPerguntas(evento)
  await alternarRespondida(evento, primeira!.id)
  expect(await textos()).toEqual(['Segunda?', 'Primeira?'])
})

it('não mexe em pergunta de outro evento', async () => {
  const [pergunta] = await listarPerguntas(evento)
  await alternarVoto(evento + 1, pergunta!.id, pessoa)
  expect((await listarPerguntas(evento))[0]?.votos).toBe(0)
})
```

```bash
bun test
```

O teste passa pelo cache também: se faltasse um `revalidateTag`, a ordem não mudaria e ele falharia.

## Gerar a versão de produção

```bash
bun run build
```

O build confere os tipos, prepara o JavaScript e já deixa prontas as páginas de endereço fixo. Um erro de tipo faz ele parar.

A página inicial lê o banco, então o build usa o `data/app.sqlite` da sua máquina. Logo que o servidor liga, ele monta a página de novo com os dados de lá.

## Rodar como em produção

Em produção o servidor exige dois segredos. Gere cada um com:

```bash sozinho
bun -e "console.log(crypto.getRandomValues(new Uint8Array(32)).toHex())"
```

Ponha-os no `.env`, que não vai para o Git:

```env
JWT_SECRET=o-primeiro
APP_SESSION_SECRET=o-segundo
```

E ligue o build:

```bash
bun run start
```

## Confira

- `bun test` passa, com quatro testes.
- `http://localhost:3000` responde com o build. Sem os segredos, o servidor diz qual falta e não liga.
