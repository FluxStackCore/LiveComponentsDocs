---
titulo: Páginas e rotas
descricao: Endereços com parte variável, molduras, telas de espera e de erro, e links.
---

Um arquivo em `app/client/src/pages/` é um endereço:

| Arquivo | Endereço |
| --- | --- |
| `index.tsx` | `/` |
| `sobre.tsx` | `/sobre` |
| `produto/[id].tsx` | `/produto/7` |
| `ajuda/[...resto].tsx` | `/ajuda/conta/senha` |
| `(loja)/carrinho.tsx` | `/carrinho` |

Arquivos em `PascalCase` e os que começam com `_` não viram endereço. Ponha ao lado da página o que só ela usa.

## Buscar dados e tratar o que não existe

```ts app/server/produtos.ts
export interface Produto {
  id: number
  nome: string
  preco: number
}

const PRODUTOS: Produto[] = [
  { id: 1, nome: 'Caderno', preco: 18.9 },
  { id: 2, nome: 'Caneta', preco: 4.5 },
]

export const listarProdutos = async () => PRODUTOS
export const buscarProduto = async (id: number) => PRODUTOS.find((produto) => produto.id === id)
```

```tsx app/client/src/pages/(loja)/produto/[id].tsx
import { buscarProduto } from '@server/produtos'
import { notFound } from '../../../framework/control-flow'
import type { Metadata, PageProps, RouteParams } from '../../../framework/routes'

type Params = RouteParams<'(loja)/produto/[id]'>

export const metadata = async ({ id }: Params): Promise<Metadata> => {
  const produto = await buscarProduto(Number(id))
  return produto ? { title: produto.nome, description: `${produto.nome} na nossa loja`, canonical: `/produto/${id}` } : {}
}

export default async function PaginaDoProduto({ params }: PageProps<'(loja)/produto/[id]'>) {
  const produto = await buscarProduto(Number(params.id))
  if (!produto) notFound()
  const preco = produto.preco.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  return (
    <h1 className="text-3xl text-white">
      {produto.nome}: {preco}
    </h1>
  )
}
```

`redirect('/outro')`, do mesmo arquivo de `notFound`, manda para outro endereço. Não ponha nenhum dos dois dentro de um `try` que engula o erro.

## Uma moldura para um grupo de páginas

A pasta entre parênteses não aparece no endereço, mas pode ter telas próprias. Esta moldura vale para tudo em `(loja)/`:

```tsx app/client/src/pages/(loja)/_layout.tsx
import type { LayoutProps } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'

export default function MolduraDaLoja({ children }: LayoutProps) {
  return (
    <div className="mx-auto max-w-3xl p-10">
      <RscLink href="/produtos" className="text-gray-400">
        Todos os produtos
      </RscLink>
      {children}
    </div>
  )
}
```

```tsx app/client/src/pages/(loja)/produtos.tsx
import { listarProdutos } from '@server/produtos'
import { RscLink } from '../../framework/RscLink'

export const title = 'Produtos'

export default async function Produtos() {
  const produtos = await listarProdutos()
  return (
    <ul className="text-white">
      {produtos.map(({ id, nome }) => (
        <li key={id}>
          <RscLink href={`/produto/${id}`}>{nome}</RscLink>
        </li>
      ))}
    </ul>
  )
}
```

Ao trocar de uma página para outra da mesma pasta, a moldura continua montada.

## Telas de espera e de erro

```tsx app/client/src/pages/(loja)/_loading.tsx
export default function Carregando() {
  return <p className="text-gray-400">Carregando…</p>
}
```

```tsx app/client/src/pages/(loja)/_error.tsx
'use client'
import type { ErrorPageProps } from '../../framework/routes'

export default function Erro({ error, reset }: ErrorPageProps) {
  return (
    <p className="text-white">
      Algo deu errado (código {error.digest}). <button onClick={reset}>Tentar de novo</button>
    </p>
  )
}
```

Em produção a mensagem do erro não vai para a tela. O `digest` é o código para achá-lo no log.

> [!NOTA]
> Com `_loading.tsx`, o envio começa antes de a página ficar pronta. Se depois ela chamar `notFound()`, a tela certa aparece, mas o status HTTP já saiu como 200.

## Só um pedaço demora

Separe a parte lenta num `<Suspense>`. O resto sai na hora:

```tsx app/client/src/pages/painel.tsx
import { Suspense } from 'react'

export const title = 'Painel'

async function Vendas() {
  await new Promise((pronto) => setTimeout(pronto, 1000)) // uma consulta demorada
  return <p>42 vendas hoje</p>
}

export default function Painel() {
  return (
    <div className="p-10 text-white">
      <h1 className="text-3xl">Painel</h1>
      <Suspense fallback={<p>Somando as vendas…</p>}>
        <Vendas />
      </Suspense>
    </div>
  )
}
```

## Links

`RscLink` troca de página sem recarregar, e busca a próxima quando o mouse para nele. Use `prefetch={false}` se só abrir o endereço já faz algo, como `/sair`.

Dentro de uma tela `'use client'`, `navigate('/x')` e `refresh()` vêm de `framework/navigation`.

Todas as opções de uma página estão na [referência](/docs/referencia/paginas).
