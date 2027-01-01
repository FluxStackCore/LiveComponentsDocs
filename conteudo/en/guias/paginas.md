---
titulo: Pages and routes
descricao: Addresses with a variable part, the header, loading and error screens, and checked links.
---

A file in `app/client/src/pages/` is an address:

| File | Address |
| --- | --- |
| `index.tsx` | `/` |
| `about.tsx` | `/about` |
| `product/[id].tsx` | `/product/7` |
| `help/[...rest].tsx` | `/help/account/password` |
| `(store)/cart.tsx` | `/cart` |

Files in `PascalCase` and those starting with `_` do not become addresses. Keep next to the page what only it uses.

## Fetch data and handle what does not exist

```ts app/server/products.ts
export interface Product {
  id: number
  name: string
  price: number
}

const PRODUCTS: Product[] = [
  { id: 1, name: 'Notebook', price: 18.9 },
  { id: 2, name: 'Pen', price: 4.5 },
]

export const listProducts = async () => PRODUCTS
export const findProduct = async (id: number) => PRODUCTS.find((product) => product.id === id)
```

```tsx app/client/src/pages/(store)/product/[id].tsx
import { findProduct } from '@server/products'
import { notFound } from '../../../framework/control-flow'
import type { Metadata, PageProps, RouteParams } from '../../../framework/routes'

type Params = RouteParams<'(store)/product/[id]'>

export const metadata = async ({ id }: Params): Promise<Metadata> => {
  const product = await findProduct(Number(id))
  return product ? { title: product.name, description: `${product.name} in our store`, canonical: `/product/${id}` } : {}
}

export default async function ProductPage({ params }: PageProps<'(store)/product/[id]'>) {
  const product = await findProduct(Number(params.id))
  if (!product) notFound()
  const price = product.price.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
  return (
    <h1 className="text-3xl text-white">
      {product.name}: {price}
    </h1>
  )
}
```

`redirect('/other')`, from the same file as `notFound`, sends to another address. Do not put either of them inside a `try` that swallows the error.

## The site header

`app/client/src/pages/_layout.tsx` is the layout around everything: the header, the `<main>` and the skip link, which helps people who navigate with the keyboard. The header is `app/client/src/components/SiteHeader.tsx`. Both are yours: change them as you like, and updates do not touch what is yours.

Attributes of `<html>` and `<body>` also come from there:

```tsx app/client/src/pages/_layout.tsx mudar
-export const document: PageDocument = {}
+export const document: PageDocument = { html: { className: 'dark' } }
```

## Title and cover image for the whole site

What belongs to every page goes in once, in the layout:

```tsx app/client/src/pages/_layout.tsx mudar
-import type { LayoutProps, PageDocument } from '../framework/routes'
+import type { LayoutProps, Metadata, PageDocument } from '../framework/routes'
+
+export const metadata: Metadata = {
+  title: { template: '%s | My store', default: 'My store' },
+  openGraph: { siteName: 'My store', image: '/cover.jpg' },
+  themeColor: '#111111',
+}
```

A page with `title = 'Products'` shows in the tab as "Products | My store", with the cover image in social media previews. It works for folders too: from the root to the page, the closest one wins.

## A layout for a group of pages

The folder in parentheses does not show in the address, but it can have screens of its own. This layout applies to everything in `(store)/`:

```tsx app/client/src/pages/(store)/_layout.tsx
import type { LayoutProps } from '../../framework/routes'
import { RscLink } from '../../framework/RscLink'

export default function StoreLayout({ children }: LayoutProps) {
  return (
    <div className="mx-auto max-w-3xl p-10">
      <RscLink href="/products" className="text-gray-400">
        All products
      </RscLink>
      {children}
    </div>
  )
}
```

```tsx app/client/src/pages/(store)/products.tsx
import { listProducts } from '@server/products'
import { RscLink } from '../../framework/RscLink'

export const title = 'Products'

export default async function Products() {
  const products = await listProducts()
  return (
    <ul className="text-white">
      {products.map(({ id, name }) => (
        <li key={id}>
          <RscLink href={`/product/${id}`}>{name}</RscLink>
        </li>
      ))}
    </ul>
  )
}
```

When you move from one page to another in the same folder, the layout stays mounted.

## Loading and error screens

```tsx app/client/src/pages/(store)/_loading.tsx
export default function Loading() {
  return <p className="text-gray-400">Loading…</p>
}
```

```tsx app/client/src/pages/(store)/_error.tsx
'use client'
import type { ErrorPageProps } from '../../framework/routes'

export default function ErrorScreen({ error, reset }: ErrorPageProps) {
  return (
    <p className="text-white">
      Something went wrong (code {error.digest}). <button onClick={reset}>Try again</button>
    </p>
  )
}
```

In production, the error message does not reach the screen. The `digest` is the code to find it in the log.

> [!NOTA]
> With `_loading.tsx`, sending starts before the page is ready. If the page then calls `notFound()`, the right screen shows, but the HTTP status has already gone out as 200.

## Only one piece is slow

Put the slow part in a `<Suspense>`. The rest goes out right away:

```tsx app/client/src/pages/dashboard.tsx
import { Suspense } from 'react'

export const title = 'Dashboard'

async function Sales() {
  await new Promise((done) => setTimeout(done, 1000)) // a slow query
  return <p>42 sales today</p>
}

export default function Dashboard() {
  return (
    <div className="p-10 text-white">
      <h1 className="text-3xl">Dashboard</h1>
      <Suspense fallback={<p>Adding up the sales…</p>}>
        <Sales />
      </Suspense>
    </div>
  )
}
```

## Links

`RscLink` changes pages without reloading, and fetches the next one before the click: when the link appears on the screen, if the server already has the page ready, or when the mouse stops on it. In development, only with the mouse. Use `prefetch={false}` if just opening the address already does something, like `/sign-out`.

The link to the page on the screen already comes with `aria-current="page"`: you can highlight the menu item with CSS alone.

### Checked links

A link to a page that does not exist is a **type error**, in the editor, in the `bun run dev` terminal and in the build:

```text
<RscLink href="/productss">      error: there is no page at this address
<RscLink href={`/product/${id}`}>  right
```

It also applies to `navigate()`, `redirect()` and to `href()` on sites with several languages. External addresses, `#anchor`, `/api/...` and files pass. What is only known at run time takes `as Href`, from `@core/utils/href`.

The variable part accepts any text: `/product/` followed by an id that does not exist gets past TypeScript, and the page answers 404.

### In a client component

`navigate('/x')` and `refresh()` come from `framework/navigation`. To know where the person is, use `framework/address`:

```tsx app/client/src/components/Progress.tsx
'use client'
import { useNavigating, usePathname } from '../framework/address'

/** A bar at the top until the next page arrives. Put it in pages/_layout.tsx. */
export function Progress() {
  const opening = useNavigating()
  const here = usePathname()
  return opening ? <div role="progressbar" aria-label={`Leaving ${here}`} className="bar" /> : null
}
```

There are also `useParams()`, `useSearchParams()` and `useLinkStatus()`. The query string (`?q=`) is empty in the first HTML, which is the same for everyone, and correct right after.

Every page option is in the [reference](/docs/referencia/paginas).
