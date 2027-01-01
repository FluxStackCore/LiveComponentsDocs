---
titulo: Formulários
descricao: Uma Server Action do início ao fim, com validação, erro na tela e segurança.
---

Uma **Server Action** é uma função do servidor que o formulário chama. Você não cria rota nem escreve `fetch`, e a página volta atualizada na mesma resposta.

## A ação

```ts app/client/src/pages/contato/actions.ts
'use server'
import { actionRequest, parseInput, t } from '@server/action'
import { getRateLimiter } from '@server/auth'

export interface Estado {
  enviado?: boolean
  erros?: Record<string, string>
  texto?: string
}

const Contato = t.Object({
  email: t.String({ format: 'email', maxLength: 200, error: 'Informe um e-mail válido.' }),
  texto: t.String({ pattern: '\\S', maxLength: 1000, error: 'Escreva a mensagem, com até 1000 letras.' }),
})

export async function enviar(_estado: Estado, formulario: FormData): Promise<Estado> {
  const entrada = parseInput(Contato, formulario)
  if (!entrada.ok) return { erros: entrada.errors, texto: String(formulario.get('texto') ?? '') }

  const vezes = await getRateLimiter().hit(`contato:${actionRequest().ip}`, 60)
  if (vezes > 5) return { erros: { texto: 'Muitas mensagens seguidas. Espere um minuto.' }, texto: entrada.data.texto }

  console.log('Mensagem de', entrada.data.email) // aqui você grava ou manda o e-mail
  return { enviado: true }
}
```

`parseInput` devolve só os campos do schema, já convertidos, ou uma mensagem para cada campo com problema. `t.Numeric()` vira número, `t.Date()` vira data, `t.BooleanString()` vira verdadeiro ou falso: não converta de novo.

## A tela

```tsx app/client/src/pages/contato/Formulario.tsx
'use client'
import { useActionState } from 'react'
import { enviar } from './actions'

export function Formulario() {
  const [estado, acao, enviando] = useActionState(enviar, {})
  if (estado.enviado) return <p role="status">Recebemos sua mensagem.</p>
  return (
    <form action={acao} className="flex flex-col gap-3">
      <input name="email" type="email" aria-label="E-mail" className="input-theme" />
      {estado.erros?.email && <p role="alert">{estado.erros.email}</p>}
      <textarea name="texto" aria-label="Mensagem" defaultValue={estado.texto} className="input-theme" />
      {estado.erros?.texto && <p role="alert">{estado.erros.texto}</p>}
      <button disabled={enviando} className="btn-theme self-start">
        Enviar
      </button>
    </form>
  )
}
```

```tsx app/client/src/pages/contato/index.tsx
import { Formulario } from './Formulario'

export const title = 'Contato'

export default function Contato() {
  return (
    <div className="mx-auto max-w-xl p-10 text-white">
      <h1 className="mb-4 text-3xl">Contato</h1>
      <Formulario />
    </div>
  )
}
```

O React limpa os campos depois do envio. Por isso a ação devolve o `texto` recusado, para a pessoa não ter de escrever de novo.

Este formulário funciona mesmo sem JavaScript, porque `action` recebe direto o que veio de `useActionState`.

## Segurança

**Toda ação é um endereço público.** Qualquer pessoa pode chamá-la com qualquer valor, mesmo que o botão não apareça para ela. Dentro de cada uma:

1. Confira quem é, com `currentUser()`, e se pode mexer **naquele** registro.
2. Valide a entrada com `parseInput`.
3. Limite a frequência do que custa caro.
4. Devolva só o que a pessoa pode ver.

Um arquivo `'use server'` publica **todas** as funções que exporta. Deixe as auxiliares em outro arquivo.

O framework cuida da origem do envio, do token CSRF e do tamanho máximo.

## Depois de gravar

- `await revalidateTag('x')`: as páginas que usam o dado são refeitas, e quem enviou já recebe a nova.
- `redirect('/x')`: a página de destino vem na mesma resposta.
- Devolver um estado: para mostrar erro ou confirmação no próprio formulário.

## Mais

- [Receber um arquivo](/docs/guias/arquivos#num-formulario) no formulário.
- [Testar a ação](/docs/guias/testes#um-formulario), com e sem alguém logado.
