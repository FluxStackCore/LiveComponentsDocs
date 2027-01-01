---
titulo: API com tipos
descricao: Criar uma rota, conferir o que entra e o que sai, e chamá-la com tipos.
---

Para as suas páginas, Server Components e Server Actions costumam bastar. Faça uma rota quando **outro programa** vai chamar: um app de celular, um webhook, um script. Ou quando a tela precisa buscar algo depois de aberta.

## Criar a rota

```ts app/server/routes/tarefas.routes.ts
import { Elysia, t } from 'elysia'

const Tarefa = t.Object({ id: t.Number(), titulo: t.String(), feita: t.Boolean() })
const Erro = t.Object({ success: t.Literal(false), error: t.String() })

const tarefas = [{ id: 1, titulo: 'Ler a documentação', feita: false }] // no seu app, o banco

export const tarefasRoutes = new Elysia({ prefix: '/tarefas', tags: ['Tarefas'] })
  .get('/', () => tarefas, {
    response: t.Array(Tarefa),
    detail: { summary: 'Listar tarefas', description: 'Todas as tarefas.' },
  })
  .post(
    '/',
    ({ body, status }) => {
      const tarefa = { id: tarefas.length + 1, titulo: body.titulo, feita: false }
      tarefas.push(tarefa)
      return status(201, tarefa)
    },
    {
      body: t.Object({ titulo: t.String({ minLength: 1, maxLength: 100 }) }),
      response: { 201: Tarefa },
      detail: { summary: 'Criar tarefa', description: 'Cria uma tarefa por fazer.' },
    },
  )
  .get(
    '/:id',
    ({ params, status }) =>
      tarefas.find(({ id }) => id === params.id) ?? status(404, { success: false, error: 'Tarefa não encontrada' }),
    {
      params: t.Object({ id: t.Numeric() }),
      response: { 200: Tarefa, 404: Erro },
      detail: { summary: 'Buscar tarefa', description: 'Uma tarefa pelo id.' },
    },
  )
```

E ligue-a:

```ts app/server/routes/index.ts mudar
+import { tarefasRoutes } from './tarefas.routes'
 import { usersRoutes } from './users.routes'
...
   // Register routes
+  .use(tarefasRoutes)
   .use(authRoutes)
```

Ela responde em `/api/tarefas` e já aparece em `/swagger`, com um botão para testar. Em produção essa tela vem fechada: `SWAGGER_ENABLED=true` a abre, e `SWAGGER_AUTH_ENABLED=true` com `SWAGGER_AUTH_PASSWORD` pede senha.

O schema confere os dois lados. Entrada errada nem chega à sua função: a resposta é 422, com o campo e o motivo, em português. Saída que não bate com `response` vira erro, em vez de vazar um campo sem querer.

## Chamar com tipos

```tsx app/client/src/live/ListaDeTarefas.tsx
'use client'
import { useEffect, useState } from 'react'
import { api } from '@client/src/lib/eden-api'

export function ListaDeTarefas() {
  const [titulos, setTitulos] = useState<string[]>([])
  const [erro, setErro] = useState('')

  useEffect(() => {
    void api.tarefas.get().then(({ data, error }) => {
      if (error) setErro('Não deu para carregar as tarefas.')
      else setTitulos(data.map((tarefa) => tarefa.titulo))
    })
  }, [])

  async function criar(titulo: string) {
    const { data, error } = await api.tarefas.post({ titulo })
    if (error) setErro(error.status === 422 ? 'Escreva um título de até 100 letras.' : 'Tente de novo.')
    else setTitulos((atuais) => [...atuais, data.titulo])
  }

  return (
    <div>
      <button onClick={() => void criar('Escrever um teste')}>Nova tarefa</button>
      <ul>
        {titulos.map((titulo) => (
          <li key={titulo}>{titulo}</li>
        ))}
      </ul>
      {erro && <p role="alert">{erro}</p>}
    </div>
  )
}
```

`api` conhece as rotas pelo TypeScript, sem gerar código. Endereço com parâmetro vira função: `api.tarefas({ id: 1 }).get()`.

`error` traz `status` e `value`. O TypeScript só libera `data` depois de você tratar o erro.

## Quem pode chamar

`.use(auth())`, de `@server/auth`, exige login em todas as rotas abaixo dele e entrega `user`. Sem login, a resposta é 401.

Pedidos que gravam (POST, PUT, DELETE) precisam do **token CSRF**. No navegador, todo `fetch` para o seu site já o manda sozinho, inclusive o das bibliotecas. De fora do navegador, use `Authorization: Bearer` sem cookie, ou busque o token:

```bash sozinho
TOKEN=$(curl -s -c cookies.txt http://localhost:3000/api/__csrf | grep -o '[0-9a-f]\{64\}')
curl -b cookies.txt -H "X-CSRF-Token: $TOKEN" -H 'Content-Type: application/json' \
  -d '{"titulo":"Pelo terminal"}' http://localhost:3000/api/tarefas
```

## Erros sempre no mesmo formato

Toda resposta de erro traz `{ success: false, error }`, e quase sempre `message`: a rota que não existe, o JSON malformado, a falta de login e o que a sua rota recusar.

- **`error`** é o código, como `NOT_FOUND` ou `Unauthenticated`. É ele que um programa compara.
- **`message`** é o texto para uma pessoa, em português. Ele pode mudar de uma versão para outra.
- No 422, quem diz o campo é `property`, e o `error` já é a frase.
