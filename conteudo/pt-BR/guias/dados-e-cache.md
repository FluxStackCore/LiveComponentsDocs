---
titulo: Dados e cache
descricao: Guardar páginas e consultas, e trocá-las na hora em que o dado muda.
---

Em produção, o servidor guarda cada página montada e a entrega pronta. Falta dizer **quando ela deixa de valer**. O melhor jeito é avisar quando o dado muda.

## Guardar uma consulta

```ts app/server/noticias.ts
import { cached, revalidateTag } from '@server/cache'

export interface Noticia {
  slug: string
  titulo: string
}

const NOTICIAS: Noticia[] = [{ slug: 'primeira', titulo: 'Primeira notícia' }] // no seu app, o banco

export const listarNoticias = cached(async () => [...NOTICIAS], { key: 'noticias', tags: ['noticias'] })

export const buscarNoticia = cached(
  async (slug: string) => NOTICIAS.find((noticia) => noticia.slug === slug) ?? null,
  { key: 'noticia', tags: (slug) => [`noticia:${slug}`] },
)

export async function publicar(noticia: Noticia) {
  NOTICIAS.unshift(noticia)
  await revalidateTag('noticias')
}
```

- `key` identifica a função. Os argumentos entram na conta: cada `slug` tem a sua cópia.
- Com `tags`, a cópia vale até alguém chamar `revalidateTag`. Com `revalidate: 60`, vale 60 segundos.
- Crie `cached` no topo do arquivo, e não dentro de uma função.

## A página acompanha

A página **herda as tags** do que leu. Não é preciso declarar nada:

```tsx app/client/src/pages/noticias/index.tsx
import { listarNoticias } from '@server/noticias'

export const title = 'Notícias'

export default async function Noticias() {
  return (
    <ul className="p-10 text-white">
      {(await listarNoticias()).map(({ slug, titulo }) => (
        <li key={slug}>
          <a href={`/noticias/${slug}`}>{titulo}</a>
        </li>
      ))}
    </ul>
  )
}
```

Depois de `publicar()`, a próxima visita a `/noticias` já traz a nova. Use sempre o `await`: sem ele, a página pode ser montada antes de a marca ser gravada.

## Deixar páginas prontas no build

As de endereço fixo já ficam. Para as que têm parte variável, diga quais:

```tsx app/client/src/pages/noticias/[slug].tsx
import { buscarNoticia, listarNoticias } from '@server/noticias'
import { notFound } from '../../framework/control-flow'
import type { PageProps } from '../../framework/routes'

export const staticParams = async () => (await listarNoticias()).map(({ slug }) => ({ slug }))

export default async function PaginaDaNoticia({ params }: PageProps<'noticias/[slug]'>) {
  const noticia = await buscarNoticia(params.slug)
  if (!noticia) notFound()
  return <h1 className="p-10 text-3xl text-white">{noticia.titulo}</h1>
}
```

As que ficarem fora da lista são montadas na primeira visita, e guardadas também. Se o build não alcança o banco, use `export const prerender = false` na página, ou `RSC_PRERENDER=false` para todas.

## Página de cada pessoa

```tsx app/client/src/pages/minha-conta.tsx
import { currentUser, pageRequest } from '@server/page'
import { redirect } from '../framework/control-flow'

export const title = 'Minha conta'
export const nav = false
export const cache = false

export default async function MinhaConta() {
  const pessoa = await currentUser()
  if (!pessoa) redirect('/entrar')
  const aba = pageRequest().searchParams.get('aba') ?? 'dados'
  return (
    <h1 className="p-10 text-3xl text-white">
      Olá, {pessoa.toJSON().name} ({aba})
    </h1>
  )
}
```

`cache = false` faz a página ser montada a cada visita, e nunca guardada, nem no navegador nem na CDN. Só assim ela enxerga login, cookies e a busca do endereço.

> [!ATENCAO]
> O que `cached` guarda é de todos. Para um dado pessoal, receba o id como argumento: `cached((pessoaId: number) => ...)`. Se a função usar uma variável de fora, todo mundo recebe a cópia da primeira pessoa.

## Durante o desenvolvimento

O cache de página fica desligado em `bun run dev`. O de `cached` funciona, e se esvazia quando você salva o arquivo.
