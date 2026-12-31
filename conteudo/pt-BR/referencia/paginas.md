---
titulo: Páginas
descricao: Nomes de arquivo, telas especiais e tudo o que uma página pode exportar.
---

Guia com exemplos: [Páginas e rotas](/docs/guias/paginas).

## Nomes de arquivo

Dentro de `app/client/src/pages/`:

| Nome | Vira |
| --- | --- |
| `index.tsx` | O endereço da pasta |
| `nome.tsx` | `/nome` |
| `[id].tsx` | Uma parte variável: `params.id`, texto |
| `[...resto].tsx` | Tudo dali em diante: `params.resto`, lista de textos |
| `(grupo)/` | Pasta que organiza, sem aparecer no endereço |
| `PascalCase.tsx`, `_nome.tsx` | Não é endereço |

- `params` chega decodificado. Não use `decodeURIComponent` nele.
- A rota mais específica ganha: nome fixo, depois `[id]`, depois `[...resto]`.
- Duas páginas no mesmo endereço são erro, no desenvolvimento e no build.

## Telas especiais

Valem para a pasta onde estão e as de dentro.

| Arquivo | Recebe | Quando aparece |
| --- | --- | --- |
| `_layout.tsx` | `{ children, params }` | Sempre, em volta da página. Continua montada na navegação |
| `_loading.tsx` | | Enquanto a página não fica pronta |
| `_error.tsx` | `{ error, reset, lang }` | Num erro. Precisa de `'use client'` |
| `_not-found.tsx` | `{ params }` | `notFound()`, ou endereço que não existe |

## O que a página exporta

| Nome | O que é |
| --- | --- |
| `default` | O componente. Recebe `{ params }` e pode ser `async` |
| `title`, `description` | Texto, ou função dos `params` |
| `metadata` | O `<head>` inteiro. Objeto ou função |
| `nav` | Nome no menu. `false` esconde |
| `cache` | `false`, `{ tags }` ou `{ revalidate }`. Veja [Cache](/docs/referencia/cache) |
| `staticParams` | Quais endereços o build deixa prontos |
| `prerender` | `false`: o build não gera esta página |

Um nome quase certo, como `titel`, gera um aviso no terminal.

### metadata

| Campo | Uso |
| --- | --- |
| `title`, `description` | Título e descrição |
| `canonical` | O endereço oficial da página |
| `openGraph` | `{ title, description, url, image, type, siteName, locale }`, para redes sociais |
| `twitter` | `{ card, site, creator }`, se for diferente |
| `robots` | `'noindex'` tira dos buscadores e do sitemap |
| `lang` | Idioma, se for diferente do resto do site |

Com `APP_URL` definido, os caminhos viram endereços completos.

## Funções

| Função | De | O que faz |
| --- | --- | --- |
| `notFound()` | `framework/control-flow` | Responde 404 |
| `redirect(url, status?)` | `framework/control-flow` | Manda para outro endereço: 307, ou 308 se for para sempre |
| `currentUser()` | `@server/page` | Quem entrou, ou `null`. Só com `cache = false` |
| `pageRequest()` | `@server/page` | `{ url, searchParams, cookies, headers, ip }`. Só com `cache = false` |
| `navigate(url, { replace? })` | `framework/navigation` | Troca de página, no navegador |
| `refresh()` | `framework/navigation` | Busca a página atual de novo |

## Componentes

| Componente | Propriedades |
| --- | --- |
| `<RscLink>` | `href`, `className`, `prefetch`, `external` e as `aria-*` |
| `<LivePage>` | `title`, `description`, `params`, `ssr` |
| `<Image>` | `src`, `alt`, `width`, `height`, `priority`, `sizes` e as de `<img>` |
| `<LiveConnection>` | Só `children`. Para usar `Live.use` fora de `<LivePage>` |

## Tipos

De `framework/routes`: `PageProps<'produto/[id]'>`, `RouteParams<'produto/[id]'>`, `LayoutProps`, `ErrorPageProps` e `Metadata`. O texto é o caminho do arquivo, e o TypeScript confere os nomes.

## sitemap.xml e robots.txt

Já existem. O sitemap traz as páginas do menu e as de `staticParams`. Para outros endereços, use `addSitemapPaths`, de `@core/plugins/built-in/rsc`, em `app/server/index.ts`. `RSC_SITEMAP=false` desliga os dois.
