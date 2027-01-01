---
titulo: Cache
descricao: What each option keeps, for how long, and how to drop it.
---

Guide with examples: [Data and cache](/docs/guias/dados-e-cache).

## On the page

| `export const cache =` | What happens |
| --- | --- |
| Nothing | Cached for `RSC_CACHE_TTL` seconds (60) |
| `{ tags: ['x'] }` | Cached until `revalidateTag('x')` |
| `{ tags: ({ id }) => ['x:' + id] }` | The same, with the tag taken from the address |
| `{ revalidate: 120 }` | Cached for 120 seconds, plus 60 while it renders again |
| `false` | Rendered for each person and never cached |

The page adds up the tags of the data it read with `cached`, and takes the shortest lifetime among them.

Who gets the cached copy:

| The page | Not signed in | Signed in, with `Authorization` or `?search` |
| --- | --- | --- |
| Declares `cache = { tags }` or `{ revalidate }` | Copy | Copy |
| Does not declare it | Copy | Rendered on each request, with the same content |
| `cache = false` | Rendered | Rendered, and it sees the person |

In development, no page is cached.

`RSC_CACHE_SWR` (60) is how long the expired copy is still served, while the page renders again in the background. With `0`, the lifetime is exact.

## personal

`personal(name, Component)`, from `framework/personal`, marks a piece that belongs to each person inside a cached page. It receives plain data and a `fallback`. [Guide](/docs/guias/parte-pessoal).

A page with `personal` is not stored in the CDN. Inside `cachedComponent` or `cached`, it throws an error.

## cached

From `@server/cache`. Keeps the result of a function.

| Option | What it is |
| --- | --- |
| `key` | Required and unique. The arguments count too |
| `tags` | A list, or a function of the arguments. No expiry |
| `revalidate` | Lifetime in seconds |

- Simultaneous calls do a single computation.
- An error is not cached.
- Accepts plain data, `Date`, `Map`, `Set` and `bigint`. A class instance throws an error.
- Create it at the top of the module. What is cached belongs to **everyone**.

`cachedComponent`, from `@server/cache/component`, does the same with a piece of a page. The props are the key.

## Drop

| Function | What it drops |
| --- | --- |
| `await revalidateTag('x')` | The data and the pages with the tag |
| `await revalidatePath('/x')` | The page, in every language. Does not drop what `cached` kept |

They apply to the process that called them. A separate script does not reach the server.

`onRevalidate(tags, fn)`, also from `@server/cache`, runs `fn` when someone invalidates one of the tags. It returns a function that stops listening. [Example](/docs/guias/dados-e-cache#avisar-quem-ja-esta-com-a-tela-aberta).

## Where it is kept

In memory, up to 32 MB (`CACHE_MAX_BYTES`): what was used longest ago leaves first. In `app/server/index.ts`, `setRscCacheDriver` changes the place. The project brings `MemoryCacheDriver`, `FileCacheDriver` and `HybridCacheDriver`, the last one with the index in memory, the content on disk and an optional ceiling (`maxEntries`).

## Pages from the build

Those with a fixed address and those from `staticParams` come out ready from `bun run build`. As soon as the server starts, it renders them again in the background, because the data may have changed.
