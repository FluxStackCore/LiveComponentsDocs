---
titulo: Pages
descricao: File names, special screens and everything a page can export.
---

Guide with examples: [Pages and routes](/docs/guias/paginas).

## File names

Inside `app/client/src/pages/`:

| Name | Becomes |
| --- | --- |
| `index.tsx` | The address of the folder |
| `name.tsx` | `/name` |
| `[id].tsx` | A variable part: `params.id`, a string |
| `[...rest].tsx` | Everything from there on: `params.rest`, a list of strings |
| `(group)/` | A folder that organizes, without showing up in the address |
| `PascalCase.tsx`, `_name.tsx` | Not an address |

- `params` arrives decoded. Do not use `decodeURIComponent` on it.
- The most specific route wins: fixed name, then `[id]`, then `[...rest]`.
- Two pages at the same address are an error, in development and in the build.

## Special screens

They apply to the folder they are in and to the ones inside it.

| File | Receives | When it appears |
| --- | --- | --- |
| `_layout.tsx` | `{ children, params }` | Always, around the page. Stays mounted during navigation |
| `_loading.tsx` | | While the page is not ready |
| `_error.tsx` | `{ error, reset, lang }` | On an error. Needs `'use client'` |
| `_not-found.tsx` | `{ params }` | `notFound()`, or an address that does not exist |

`_layout.tsx` can also export `title`, `description` and `metadata`, which apply to the pages inside it. The one at the root of `pages/` also accepts `document`, with the attributes of `<html>` and `<body>`. See [The site header](/docs/guias/paginas#o-cabecalho-do-site).

## What the page exports

| Name | What it is |
| --- | --- |
| `default` | The component. Receives `{ params }` and can be `async` |
| `title`, `description` | Text, or a function of `params` |
| `metadata` | The whole `<head>`. Object or function |
| `nav` | Name in the menu. `false` hides it |
| `cache` | `false`, `{ tags }` or `{ revalidate }`. See [Cache](/docs/referencia/cache) |
| `staticParams` | Which addresses the build renders ahead of time |
| `prerender` | `false`: the build does not generate this page |

A name that is almost right, such as `titel`, causes a warning in the terminal.

### metadata

| Field | Use |
| --- | --- |
| `title`, `description` | Title and description. In a `_layout.tsx`, the title can be `{ template: '%s \| Store', default: 'Store' }` |
| `canonical` | The official address of the page |
| `openGraph` | `{ title, description, url, image, type, siteName, locale }`, for social networks |
| `twitter` | `{ card, site, creator }`, if it is different |
| `robots` | `'noindex'` keeps it out of search engines and the sitemap |
| `lang` | Language, if it differs from the rest of the site |
| `icons`, `manifest`, `themeColor` | Icons, installation on phones and the color of the bar. Without `icons`, `/favicon.svg` is used |

With `APP_URL` set, paths become full addresses.

## Functions

| Function | From | What it does |
| --- | --- | --- |
| `notFound()` | `framework/control-flow` | Answers 404 |
| `redirect(url, status?)` | `framework/control-flow` | Sends to another address: 307, or 308 if it is permanent |
| `currentUser()` | `@server/page` | Who is signed in, or `null`. Only with `cache = false`, or inside [`personal`](/docs/guias/parte-pessoal) |
| `pageRequest()` | `@server/page` | `{ url, searchParams, cookies, headers, ip }`. Same condition |
| `liveState(Class)` | `@server/page` | The current state of a `singleton` Live Component |
| `navigate(url, { replace?, scroll? })` | `framework/navigation` | Changes pages, in the browser |
| `refresh()` | `framework/navigation` | Fetches the current page again |
| `usePathname()`, `useParams()`, `useSearchParams()` | `framework/address` | Where the person is |
| `useNavigating()`, `useLinkStatus()` | `framework/address` | Where they are going |

## Components

| Component | Props |
| --- | --- |
| `<RscLink>` | `href`, `prefetch`, `replace`, `scroll`, `external` and those of `<a>` |
| `<LivePage>` | `title`, `description`, `params`, `ssr` |
| `<Image>` | `src`, `alt`, `width`, `height`, `priority`, `sizes` and those of `<img>` |
| `<Script>` | `src`, or `id` with code inside; `strategy`, `onReady`, `onLoad`, `onError` |
| `<LiveConnection>` | Only `children`. To use `Live.use` outside `<LivePage>` |

## Types

From `framework/routes`: `PageProps<'product/[id]'>`, `RouteParams<'product/[id]'>`, `LayoutProps`, `ErrorPageProps`, `PageDocument` and `Metadata`. The string is the path of the file, and TypeScript checks the names.

## sitemap.xml and robots.txt

They already exist. The sitemap has the pages in the menu and those from `staticParams`. For other addresses, use `addSitemapPaths`, from `@core/plugins/built-in/rsc`, in `app/server/index.ts`. `RSC_SITEMAP=false` turns both off.
