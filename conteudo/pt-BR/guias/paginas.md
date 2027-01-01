---
titulo: Páginas e rotas
descricao: Endereços com parte variável, o cabeçalho, telas de espera e de erro, e links conferidos.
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

## O cabeçalho do site

`app/client/src/pages/_layout.tsx` é a moldura de tudo: o cabeçalho, o `<main>` e o link de pular o menu, que ajuda quem navega pelo teclado. O cabeçalho é `app/client/src/components/SiteHeader.tsx`. Os dois são seus: mude à vontade, e as atualizações não mexem no que é seu.

Atributos do `<html>` e do `<body>` também saem dali:

```tsx app/client/src/pages/_layout.tsx mudar
-export const document: PageDocument = {}
+export const document: PageDocument = { html: { className: 'dark' } }
```

## Título e capa para o site inteiro

O que é de todas as páginas vai uma vez só, na moldura:

```tsx app/client/src/pages/_layout.tsx mudar
-import type { LayoutProps, PageDocument } from '../framework/routes'
+import type { LayoutProps, Metadata, PageDocument } from '../framework/routes'
+
+export const metadata: Metadata = {
+  title: { template: '%s | Minha loja', default: 'Minha loja' },
+  openGraph: { siteName: 'Minha loja', image: '/capa.jpg' },
+  themeColor: '#111111',
+}
```

Uma página com `title = 'Produtos'` aparece na aba como "Produtos | Minha loja", com a capa na prévia das redes sociais. Vale para as pastas também: da raiz para a página, ganha o mais próximo.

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

`RscLink` troca de página sem recarregar, e busca a próxima antes do clique: quando o link aparece na tela, se o servidor já tem a página pronta, ou quando o mouse para nele. Em desenvolvimento, só com o mouse. Use `prefetch={false}` se só abrir o endereço já faz algo, como `/sair`.

O link da página que está na tela já sai com `aria-current="page"`: dá para marcar o item do menu só com CSS.

### Links conferidos

Link para uma página que não existe é **erro de tipo**, no editor, no terminal do `bun run dev` e no build:

```text
<RscLink href="/produtoss">      erro: não há página nesse endereço
<RscLink href={`/produto/${id}`}>  certo
```

Vale também em `navigate()`, `redirect()` e no `href()` dos sites com idiomas. Endereço de fora, `#ancora`, `/api/...` e arquivos passam. O que só se conhece ao rodar leva `as Href`, de `@core/utils/href`.

A parte variável aceita qualquer texto: `/produto/` seguido de um id que não existe passa pelo TypeScript, e a página responde 404.

### Numa tela do navegador

`navigate('/x')` e `refresh()` vêm de `framework/navigation`. Para saber onde a pessoa está, `framework/address`:

```tsx app/client/src/components/Progresso.tsx
'use client'
import { useNavigating, usePathname } from '../framework/address'

/** Uma barra no topo enquanto a próxima página não chega. Ponha em pages/_layout.tsx. */
export function Progresso() {
  const abrindo = useNavigating()
  const aqui = usePathname()
  return abrindo ? <div role="progressbar" aria-label={`Saindo de ${aqui}`} className="barra" /> : null
}
```

Há ainda `useParams()`, `useSearchParams()` e `useLinkStatus()`. A busca do endereço (`?q=`) vem vazia no primeiro HTML, que é igual para todos, e certa logo depois.

Todas as opções de uma página estão na [referência](/docs/referencia/paginas).
