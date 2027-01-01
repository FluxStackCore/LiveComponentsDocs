---
titulo: 7. Testes e build
descricao: Testar as regras, o formulário e o tempo real, e gerar a versão de produção.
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

O teste passa pelo cache também: se faltasse um `revalidateTag`, a ordem não mudaria e ele falharia.

## Testar o formulário e o tempo real

`runAction` chama uma Server Action como o formulário chamaria. `testLive` liga vários clientes a um servidor na memória. Nenhum dos dois abre navegador:

```ts tests/ao-vivo.test.ts
import { expect, it } from 'bun:test'
import { testLive } from '@fluxstack/live-client/testing'
import { criar } from '@client/src/pages/novo/actions'
import { SqliteUserProvider } from '@server/db/accounts'
import { criarEvento } from '@server/eventos'
import { LivePerguntas } from '@server/live/LivePerguntas'
import { EventoRoom } from '@server/live/rooms/EventoRoom'
import { runAction } from '@server/testing'

const novoEvento = (titulo: string) => {
  const formulario = new FormData()
  formulario.set('titulo', titulo)
  return formulario
}

it('só quem entrou cria um evento', async () => {
  expect(await runAction(criar, { args: [{}, novoEvento('Aula')] })).toEqual({ redirect: '/entrar' })
  const user = { name: 'Bia', email: 'bia@teste.com' }
  const resposta = await runAction(criar, { user, args: [{}, novoEvento('Aula')] })
  expect(resposta).toMatchObject({ redirect: expect.stringContaining('/eventos/') })
})

it('a pergunta aparece para os outros, e só o dono a responde', async () => {
  const contas = new SqliteUserProvider()
  const dono = (await contas.createUser({ name: 'Caio', email: 'caio@teste.com', password: 'segredo' })).getAuthId()
  const aluno = (await contas.createUser({ name: 'Duda', email: 'duda@teste.com', password: 'segredo' })).getAuthId()
  const eventoId = await criarEvento('Aula', dono)

  const live = await testLive({ components: [LivePerguntas], rooms: [EventoRoom] })
  const entrar = async (id: number) =>
    (await live.connect({ user: { id: String(id) } })).mount(LivePerguntas, { initialState: { eventoId } })
  const [telaDoDono, telaDoAluno] = [await entrar(dono), await entrar(aluno)]

  await telaDoAluno.call('perguntar', { texto: 'Cai na prova?' })
  await telaDoDono.waitFor(({ perguntas }) => perguntas[0]?.texto === 'Cai na prova?')

  const { id } = telaDoDono.state.perguntas[0]!
  await expect(telaDoAluno.call('responder', { id })).rejects.toThrow('Só quem criou o evento')
  await telaDoDono.call('responder', { id })
  await telaDoAluno.waitFor(({ perguntas }) => perguntas[0]?.respondida === true)
  await live.close()
})
```

```bash
bun test
```

## Gerar a versão de produção

```bash
bun run build
```

O build confere os tipos, prepara o JavaScript e já deixa prontas as páginas de endereço fixo. Um erro de tipo faz ele parar.

A página inicial lê o banco, então o build usa o `data/app.sqlite` da sua máquina. Logo que o servidor liga, ele monta a página de novo com os dados de lá.

## Rodar como em produção

```bash
bun run start
```

Ele liga e mostra alguns avisos: o que falta para um site de verdade. Resolvemos todos no próximo capítulo.

## Confira

- `bun test` passa, com seis testes.
- `http://localhost:3000` responde com o build.
