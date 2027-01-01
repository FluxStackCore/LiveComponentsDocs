---
titulo: Data and cache
descricao: Cache pages and queries, and replace them the moment the data changes.
---

In production, the server keeps each rendered page and serves it ready-made. What is missing is saying **when it stops being valid**. The best way is to say so when the data changes.

## Cache a query

```ts app/server/news.ts
import { cached, revalidateTag } from '@server/cache'

export interface Article {
  slug: string
  title: string
}

const NEWS: Article[] = [{ slug: 'first', title: 'First article' }] // in your app, the database

export const listNews = cached(async () => [...NEWS], { key: 'news', tags: ['news'] })

export const findArticle = cached(
  async (slug: string) => NEWS.find((article) => article.slug === slug) ?? null,
  { key: 'article', tags: (slug) => [`article:${slug}`] },
)

export async function publish(article: Article) {
  NEWS.unshift(article)
  await revalidateTag('news')
}
```

- `key` identifies the function. The arguments count too: each `slug` has its own copy.
- With `tags`, the copy is valid until someone calls `revalidateTag`. With `revalidate: 60`, it is valid for 60 seconds.
- Call `cached` at the top of the file, and not inside a function. Inside one person's render, it caches nothing, and warns in the console.

## The page follows

The page **inherits the tags** of what it read. There is nothing to declare:

```tsx app/client/src/pages/news/index.tsx
import { listNews } from '@server/news'

export const title = 'News'

export default async function News() {
  return (
    <ul className="p-10 text-white">
      {(await listNews()).map(({ slug, title }) => (
        <li key={slug}>
          <a href={`/news/${slug}`}>{title}</a>
        </li>
      ))}
    </ul>
  )
}
```

After `publish()`, the next visit to `/news` already has the new one. Always use the `await`: without it, the page may be rendered before the change is recorded.

People who are signed in also get the cached copy, if the page declares how it is renewed:

```tsx app/client/src/pages/latest.tsx
import { listNews } from '@server/news'

export const title = 'Latest'
export const cache = { tags: ['news'] }

export default async function Latest() {
  return <p className="p-10 text-white">{(await listNews()).length} articles</p>
}
```

Without the `cache` line, the page is rendered again on every visit from someone signed in, with the same content.

## When the lifetime ends

On a page with a lifetime, nobody waits. For another 60 seconds after it ends (`RSC_CACHE_SWR`), visitors get the cached copy right away, and the page is rendered again in the background, only once. The next visit already gets the new one.

The price: a page with few visits may show, once, content from up to `lifetime + 60` seconds ago. Need the exact lifetime? `RSC_CACHE_SWR=0`. None of this applies to `revalidateTag`: the replacement is immediate.

## Tell people who already have the screen open

The new page only reaches those who open it afterwards. A [Live Component](/docs/guias/tempo-real) can listen to the same tag:

```ts app/server/live/LiveNews.ts
import { LiveComponent } from '@core/types/types'
import { onRevalidate } from '@server/cache'
import { listNews } from '@server/news'

export class LiveNews extends LiveComponent<typeof LiveNews.defaultState> {
  static componentName = 'LiveNews'
  static publicActions = [] as const
  static updatableFields = [] as const
  static defaultState = { titles: [] as string[] }

  private stop = () => {}

  protected override onMount() {
    this.stop = onRevalidate(['news'], () => this.load())
    return this.load()
  }

  protected override onDestroy() {
    this.stop()
  }

  private async load() {
    this.state.titles = (await listNews()).map(({ title }) => title)
  }
}
```

It does not matter who called `revalidateTag`: a route, a form, a job. Several notices in a row become a single lookup.

## Render pages during the build

Pages with a fixed address are already rendered there. For those with a variable part, say which ones:

```tsx app/client/src/pages/news/[slug].tsx
import { findArticle, listNews } from '@server/news'
import { notFound } from '../../framework/control-flow'
import type { PageProps } from '../../framework/routes'

export const staticParams = async () => (await listNews()).map(({ slug }) => ({ slug }))

export default async function ArticlePage({ params }: PageProps<'news/[slug]'>) {
  const article = await findArticle(params.slug)
  if (!article) notFound()
  return <h1 className="p-10 text-3xl text-white">{article.title}</h1>
}
```

Those left out of the list are rendered on the first visit, and cached too. If the build cannot reach the database, use `export const prerender = false` in the page, or `RSC_PRERENDER=false` for all of them.

## A page for each person

```tsx app/client/src/pages/my-account.tsx
import { currentUser, pageRequest } from '@server/page'
import { redirect } from '../framework/control-flow'

export const title = 'My account'
export const nav = false
export const cache = false

export default async function MyAccount() {
  const user = await currentUser()
  if (!user) redirect('/entrar')
  const tab = pageRequest().searchParams.get('tab') ?? 'details'
  return (
    <h1 className="p-10 text-3xl text-white">
      Hello, {user.toJSON().name} ({tab})
    </h1>
  )
}
```

`/entrar` is the sign-in page that comes with the project. `cache = false` makes the page render on every visit, and never be cached, neither in the browser nor in the CDN. Only then can it see the sign-in, the cookies and the query string.

> [!ATENCAO]
> What `cached` keeps belongs to everyone. For personal data, take the id as an argument: `cached((userId: number) => ...)`. If the function uses a variable from outside, everyone gets the first person's copy.

Is only one piece of the page personal? Keep the page cached and use a [personal part](/docs/guias/parte-pessoal): it opens faster.

## During development

The page cache is off in `bun run dev`. The `cached` one works, and is cleared when you save the file.
