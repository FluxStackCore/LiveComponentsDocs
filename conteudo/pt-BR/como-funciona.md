---
titulo: Como funciona
descricao: As quatro peças do FluxStack, onde cada código roda e o que viaja entre servidor e navegador.
---

Um projeto FluxStack é **um processo** que atende três coisas na mesma porta: páginas, API e tempo real. Por estarem juntas, elas dividem os tipos, o login e o banco, sem um serviço chamar o outro pela rede.

| Peça | Quem faz | Onde você escreve |
| --- | --- | --- |
| Páginas | React 19, com Server Components | `app/client/src/pages/` |
| API | Elysia | `app/server/routes/` |
| Tempo real | Live Components | `app/server/live/` |
| Tudo no ar | Bun, com Vite no desenvolvimento | `app/server/index.ts` |

## Onde cada código roda

Uma página é um **server component**: roda no servidor e manda HTML. Pode ler o banco direto. Não pode ter `useState` nem `onClick`.

Um arquivo que começa com `'use client'` roda no servidor, para o primeiro HTML, **e** no navegador. Aí entram estado, eventos e `Live.use`.

O caminho comum é a página buscar os dados e passar para um pedaço interativo:

```tsx app/client/src/pages/estoque/index.tsx
import { Busca } from './Busca'

export const title = 'Estoque'

const lerProdutos = async () => ['Caderno', 'Caneta', 'Lápis'] // no seu app, do banco

export default async function Estoque() {
  return <Busca produtos={await lerProdutos()} />
}
```

```tsx app/client/src/pages/estoque/Busca.tsx
'use client'
import { useState } from 'react'

export function Busca({ produtos }: { produtos: string[] }) {
  const [texto, setTexto] = useState('')
  return (
    <div className="p-10 text-white">
      <input aria-label="Buscar" className="input-theme" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <ul>
        {produtos
          .filter((nome) => nome.toLowerCase().includes(texto.toLowerCase()))
          .map((nome) => (
            <li key={nome}>{nome}</li>
          ))}
      </ul>
    </div>
  )
}
```

Se uma tela `'use client'` tentar importar código do servidor, com seus segredos, **o build para** e diz qual arquivo foi. As classes de tempo real são a exceção: delas o navegador recebe só um resumo, sem os métodos.

## O HTML é igual para todos

Em produção, a página montada fica guardada e serve a todo mundo. É isso que a deixa rápida, e traz uma regra: **o nome de quem entrou não pode estar nela**. Há três caminhos:

- Só um pedaço é da pessoa, e ele importa? Marque-o com [`personal`](/docs/guias/parte-pessoal): a página sai guardada, e o servidor monta só ele.
- É só o nome no menu? Busque-o no navegador, com `useSessionUser()`.
- A página toda é da pessoa? Declare `export const cache = false`, e ela é montada para cada um.

Se você esquecer e chamar `currentUser()` numa página comum, ela dá erro. É de propósito: melhor um erro seu do que o nome de alguém na tela de outro.

## O que viaja na conexão

Quando uma tela com `Live.use` abre:

1. O navegador abre a conexão e pede para montar o componente.
2. O servidor confere o login, cria a instância da classe, roda `onMount()` e manda o estado.
3. Você chama uma ação. O servidor confere se ela está em `publicActions`, roda o método e responde.
4. Cada campo que mudou vai para todas as telas daquele componente. O que não mudou não vai. Numa [lista](/docs/guias/tempo-real#listas), vai só o item que mudou.
5. Se a rede cai, o navegador tenta de novo sozinho e volta ao último estado, que ele guardou assinado pelo servidor.

Meça a ida e volta de uma chamada vazia, do seu navegador até este site:

[demo:latencia]

A conexão usa **SSE** (o servidor manda por uma resposta que não termina, e o navegador responde com pedidos comuns). Se uma rede bloquear isso, cai para HTTP. Para jogos e cursores, `VITE_LIVE_TRANSPORT=websocket` usa WebSocket.

## Três tipos de estado

| No componente | O navegador |
| --- | --- |
| `this.state` | Lê. Só grava os campos listados em `updatableFields` |
| `this.$private` | Nunca vê. Bom para chaves e ids internos |
| `this.$auth` | Vê quem entrou, mas não muda |

> [!ATENCAO]
> Sem `updatableFields`, o navegador **não grava campo nenhum**: só as ações mudam o estado. Foi uma mudança da 1.26; antes, sem a lista, ele gravava todos. Declare-a sempre, mesmo vazia: `static updatableFields = [] as const`.
