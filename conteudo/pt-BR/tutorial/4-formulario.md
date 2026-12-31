---
titulo: 4. Login e formulário
descricao: Quem entrou na conta cria um evento, com uma Server Action.
---

O login já vem pronto em `/entrar`. Ele usa **Server Actions**: funções do servidor que um formulário chama direto, sem criar rota.

## Voltar para o lugar certo

Depois de entrar, o exemplo leva a pessoa para o blog, que apagamos. Mude os dois destinos:

```ts app/client/src/pages/entrar/actions.ts mudar
   const result = await login(input.data)
-  if (result.ok) redirect('/blog')
+  if (result.ok) redirect('/')
...
   const result = await register(input.data)
-  if (result.ok) redirect('/blog')
+  if (result.ok) redirect('/')
```

## Guardar o evento

Acrescente `criarEvento`, e ponha a lista em cache:

```ts app/server/eventos.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Evento {
  id: number
  titulo: string
  dono: string
  donoId: number
}

const EVENTO = `SELECT eventos.id, titulo, users.name AS dono, dono_id AS donoId
  FROM eventos JOIN users ON users.id = dono_id`

export const listarEventos = cached(
  async () => db().query<Evento, []>(`${EVENTO} ORDER BY eventos.id DESC LIMIT 50`).all(),
  { key: 'eventos', tags: ['eventos'] },
)

export const buscarEvento = (id: number) => db().query<Evento, [number]>(`${EVENTO} WHERE eventos.id = ?`).get(id)

export async function criarEvento(titulo: string, donoId: number): Promise<number> {
  const { lastInsertRowid } = db().query('INSERT INTO eventos (titulo, dono_id) VALUES (?, ?)').run(titulo, donoId)
  await revalidateTag('eventos')
  return Number(lastInsertRowid)
}
```

`cached` guarda o resultado, e a página que o usou, até alguém chamar `revalidateTag('eventos')`. É por isso que criar um evento já atualiza a página inicial de todo mundo.

## A ação

```ts app/client/src/pages/novo/actions.ts
'use server'
import { parseInput, t } from '@server/action'
import { currentUser } from '@server/auth/action'
import { criarEvento } from '@server/eventos'
import { redirect } from '../../framework/control-flow'

export interface Estado {
  erro?: string
}

const NovoEvento = t.Object({
  titulo: t.String({ pattern: '\\S', maxLength: 80, error: 'Escreva um título de até 80 letras.' }),
})

export async function criar(_estado: Estado, formulario: FormData): Promise<Estado> {
  const pessoa = await currentUser()
  if (!pessoa) redirect('/entrar')
  const entrada = parseInput(NovoEvento, formulario)
  if (!entrada.ok) return { erro: entrada.errors.titulo ?? 'Dados inválidos.' }
  const id = await criarEvento(entrada.data.titulo.trim(), Number(pessoa.getAuthId()))
  redirect(`/eventos/${id}`)
}
```

> [!ATENCAO]
> Uma Server Action é um endereço público: qualquer pessoa pode chamá-la, com qualquer valor. Por isso o login e a validação ficam **dentro** dela, e não só na tela.

## O formulário

A tela do formulário mostra erros e desliga o botão enquanto envia. Isso acontece no navegador, então o arquivo começa com `'use client'`:

```tsx app/client/src/pages/novo/Formulario.tsx
'use client'
import { useActionState } from 'react'
import { criar } from './actions'

export function Formulario() {
  const [estado, acao, enviando] = useActionState(criar, {})
  return (
    <form action={acao} className="mt-6 flex flex-col gap-3">
      <input name="titulo" aria-label="Título" placeholder="Ex.: Aula de segunda" className="input-theme" />
      {estado.erro && (
        <p role="alert" className="text-red-400">
          {estado.erro}
        </p>
      )}
      <button disabled={enviando} className="btn-theme self-start">
        Criar evento
      </button>
    </form>
  )
}
```

`Formulario.tsx` começa com letra maiúscula, então não vira um endereço.

## A página

```tsx app/client/src/pages/novo/index.tsx
import { currentUser } from '@server/page'
import { redirect } from '../../framework/control-flow'
import { Formulario } from './Formulario'

export const title = 'Novo evento'
export const cache = false

export default async function NovoEvento() {
  if (!(await currentUser())) redirect('/entrar')
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Novo evento</h1>
      <Formulario />
    </div>
  )
}
```

Páginas são guardadas e iguais para todo mundo. `export const cache = false` muda isso: a página passa a ser montada para cada pessoa, e só assim pode chamar `currentUser()`.

## Confira

- `/novo` sem login leva para `/entrar`. Crie uma conta e volte.
- Enviar vazio mostra "Escreva um título de até 80 letras."
- Crie um evento: você cai na página dele, e ele aparece na inicial.
