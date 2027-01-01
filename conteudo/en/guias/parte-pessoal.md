---
titulo: Each person's part
descricao: The page comes from the cache, right away, and only one piece of it is rendered for whoever asked.
---

A product page is the same for everyone, except for the cart in the corner. Rendering the whole page for each person, just because of it, is expensive. With `personal`, the page comes out of the cache right away and the server renders **only that person's piece**, in the same response.

Next.js calls this Partial Prerendering.

## An example

```tsx app/client/src/pages/storefront.tsx
import { cached } from '@server/cache'
import { currentUser } from '@server/page'
import { personal } from '../framework/personal'

const readStorefront = cached(async () => ['Notebook', 'Pen'], { key: 'storefront', tags: ['storefront'] })

const Greeting = personal('greeting', async ({ hello }: { hello: string }) => {
  const user = await currentUser() // only in here
  if (!user) return <a href="/entrar">Sign in</a>
  return (
    <a href="/conta">
      {hello}, {user.toJSON().name}
    </a>
  )
})

export const title = 'Storefront'
export const cache = { tags: ['storefront'] }

export default async function Storefront() {
  return (
    <div className="p-10 text-white">
      <Greeting hello="Hello" fallback={<a href="/conta">My account</a>} />
      <ul>
        {(await readStorefront()).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </div>
  )
}
```

`/entrar` (sign in) and `/conta` (account) are pages that come with the project.

- **The name** (`'greeting'`) is unique in the app. If it is repeated, the build stops.
- **The `fallback`** shows until the part arrives, and stays in its place without JavaScript, for a bot, or if the part fails. Use something that is useful on its own, such as a link.
- **The props** are plain data: text, number, list, object. Functions, dates and `children` do not go through.

## When it updates

After a Server Action, after a write through the `api` client, and when someone signs in or out, in any tab. Saved something with a plain `fetch`? Call `refresh()`, from `framework/navigation`.

When someone navigates through a link, the page comes from the cache and the parts arrive in a second request, only for whoever asked.

## What can go wrong, and what happens

| If the part... | The page |
| --- | --- |
| Is slow | Does not wait. Neither do the other parts |
| Throws an error or calls `notFound()` | Carries on, with the `fallback`. The error goes to the log |
| Calls `redirect()` | Goes to the other address |

## What is guaranteed, and what is up to you

The cached copy, the one from the build and the one in the CDN carry only the `fallback`. A response that carries a part never goes out as public.

What no framework can separate is still up to you:

- **A variable at the top of the file** belongs to every request. Do not keep someone's data there.
- **`cached` inside the part** must receive the person's id as an argument. Call `cached` at the top of the file.

> [!ATENCAO]
> The HTML of a page with a personal part does not stay in the CDN, not even for people who are not signed in. Your server still does not render the page, but it answers every visit. A part in the root layout does this to the whole site.

## Which of the three to use

| You want | Use |
| --- | --- |
| One piece for the person, that shows up together with the page | `personal` |
| Only the name in the menu, and the page in the CDN | `useSessionUser()`, in a `'use client'` component |
| The whole page to be the person's | [`export const cache = false`](/docs/guias/dados-e-cache#pagina-de-cada-pessoa) |
