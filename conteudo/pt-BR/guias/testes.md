---
titulo: Testes
descricao: Testar regras, rotas e páginas com o que já vem no Bun.
---

```bash
bun test
```

Ele roda o que estiver em `tests/`, com os mesmos atalhos de importação do projeto (`@server/...`). O banco dos testes é novo e fica na memória.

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

## Uma regra

Deixe as regras em funções comuns, fora de rotas e componentes. Testar vira chamar e conferir. O [capítulo 7 do tutorial](/docs/tutorial/7-testes) faz isso com banco e cache.

## O site inteiro

Para clicar em botões e abrir duas janelas, use o [Playwright](https://playwright.dev) contra `bun run start`. É o único jeito de conferir o tempo real de ponta a ponta. Em cada teste, espere o botão deixar de estar desligado: é o sinal de que a conexão está pronta.

## Antes de publicar

```bash
bunx tsc --noEmit
bun run lint
bun run build
```

`bun run build` já confere os tipos, e para se houver erro.
