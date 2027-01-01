---
titulo: Testes
descricao: Regras, rotas, formulários e tempo real, com o que já vem no Bun e sem abrir navegador.
---

```bash
bun test
```

Ele roda o que estiver em `tests/`, com os mesmos atalhos de importação do projeto (`@server/...`). O banco dos testes é novo, e os arquivos enviados vão para uma pasta temporária: os seus dados não são tocados.

## Uma rota, sem abrir porta

```ts tests/saude.test.ts
import { beforeAll, expect, it } from 'bun:test'
import { appInstance } from '@server/app'
import { initAuth } from '@server/auth'

beforeAll(() => void initAuth()) // no app, quem liga o login é o index.ts

const pedir = (caminho: string, opcoes?: RequestInit) =>
  appInstance.handle(new Request(`http://localhost${caminho}`, opcoes))

it('a API está no ar', async () => {
  const resposta = await pedir('/api/health')
  expect(resposta.status).toBe(200)
  expect(await resposta.json()).toMatchObject({ status: 'ok' })
})

it('quem não entrou não vê os usuários', async () => {
  expect((await pedir('/api/users')).status).toBe(401)
})
```

`appInstance` tem as rotas, mas não os plugins nem o login. O token CSRF, por exemplo, não é pedido aqui. E, sem `initAuth()`, toda rota que exige login responde 500.

## Um formulário

`runAction` roda uma Server Action com o pedido que ela teria, com ou sem alguém logado. Esta ação pede login:

```ts app/client/src/pages/apelido/actions.ts
'use server'
import { parseInput, t } from '@server/action'
import { currentUser } from '@server/auth/action'
import { redirect } from '../../framework/control-flow'

const Apelido = t.Object({ apelido: t.String({ pattern: '\\S', maxLength: 20, error: 'Escreva um apelido.' }) })

export async function trocarApelido(_estado: object, formulario: FormData): Promise<{ erro?: string; novo?: string }> {
  if (!(await currentUser())) redirect('/entrar')
  const entrada = parseInput(Apelido, formulario)
  return entrada.ok ? { novo: entrada.data.apelido.trim() } : { erro: entrada.errors.apelido ?? 'Dados inválidos.' }
}
```

```ts tests/apelido.test.ts
import { expect, it } from 'bun:test'
import { trocarApelido } from '@client/src/pages/apelido/actions'
import { runAction } from '@server/testing'

const formulario = (apelido: string) => {
  const dados = new FormData()
  dados.set('apelido', apelido)
  return dados
}

it('quem não entrou vai para o login', async () => {
  expect(await runAction(trocarApelido, { args: [{}, formulario('Nina')] })).toEqual({ redirect: '/entrar' })
})

it('quem entrou troca, e em branco não vale', async () => {
  const user = { name: 'Ana', email: 'ana@exemplo.com' }
  expect(await runAction(trocarApelido, { user, args: [{}, formulario(' Nina ')] })).toEqual({ value: { novo: 'Nina' } })
  const { value } = await runAction(trocarApelido, { user, args: [{}, formulario('')] })
  expect(value?.erro).toBe('Escreva um apelido.')
})
```

O resultado é `{ value }`, `{ redirect }` ou `{ notFound: true }`. A conta de `user` é criada na primeira vez, no banco dos testes.

## O tempo real

`testLive` liga um servidor de verdade, na memória, e conecta quantos clientes você quiser. As conferências são as da produção: login, `publicActions`, `updatableFields`, salas e queda de conexão.

```ts app/server/live/LivePlacar.ts
import { LiveComponent } from '@core/types/types'

export class LivePlacar extends LiveComponent<typeof LivePlacar.defaultState> {
  static componentName = 'LivePlacar'
  static singleton = true
  static publicActions = ['marcar', 'zerar'] as const
  static actionAuth = { zerar: { roles: ['juiz'] } }
  static updatableFields = [] as const
  static defaultState = { gols: 0 }

  marcar() {
    this.state.gols++
  }

  zerar() {
    this.state.gols = 0
  }
}
```

```ts tests/placar.test.ts
import { expect, it } from 'bun:test'
import { testLive } from '@fluxstack/live-client/testing'
import { LivePlacar } from '@server/live/LivePlacar'

it('o gol aparece para os dois, e só o juiz zera', async () => {
  const live = await testLive({ components: [LivePlacar] })
  const torcida = await (await live.connect()).mount(LivePlacar)
  const juiz = await (await live.connect({ user: { id: '1', roles: ['juiz'] } })).mount(LivePlacar)

  await torcida.call('marcar')
  await juiz.waitFor((estado) => estado.gols === 1)

  await expect(torcida.call('zerar')).rejects.toThrow()
  await juiz.call('zerar')
  await torcida.waitFor((estado) => estado.gols === 0)
  await live.close()
})

it('quem cai volta para o placar de agora', async () => {
  const live = await testLive({ components: [LivePlacar] })
  const ana = await live.connect()
  const placar = await ana.mount(LivePlacar)
  const outro = await (await live.connect()).mount(LivePlacar)
  ana.goOffline()
  await outro.call('marcar')
  await ana.goOnline()
  await placar.waitFor((estado) => estado.gols === 1)
  await live.close()
})
```

- `await componente.call('acao', dado)` termina com o estado novo já recebido.
- `componente.set('campo', valor)` grava como o `$field` da tela.
- Componente com salas: passe-as em `rooms: [SuaSala]`.

## Uma regra

Deixe as regras em funções comuns, fora de rotas e componentes. Testar vira chamar e conferir. O [capítulo 7 do tutorial](/docs/tutorial/7-testes) faz isso com banco e cache.

## O site inteiro

Para clicar em botões e abrir duas janelas, use o [Playwright](https://playwright.dev) contra `bun run start`. Em cada teste, espere o botão deixar de estar desligado: é o sinal de que a conexão está pronta.

## Antes de publicar

```bash
bun run lint
bun run build
```

`bun run build` confere os tipos e os links, e para se houver erro.
