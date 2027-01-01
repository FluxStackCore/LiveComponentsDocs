---
titulo: Vindo do Next.js
descricao: O que não existe aqui, o que muda de nome, como migrar e quando ficar no Next.js.
---

Se você usa o App Router, já conhece a maior parte: Server Components, Server Actions, `revalidateTag`, um arquivo por endereço. O que muda é o tempo real, que vem junto, e o servidor, que é um só e é seu.

## A diferença que mais pega

**Aqui a página é igual para todos e fica guardada**, por 60 segundos ou até um `revalidateTag`.

No Next.js, ler um cookie torna a página dinâmica sem avisar. Aqui é você quem diz: login, cookie ou `?busca=` pedem `export const cache = false`. Sem a linha, `currentUser()` e `pageRequest()` dão erro, em vez de guardar a página com o nome de alguém.

## O que não existe aqui

Confira antes de migrar:

| No Next.js | Aqui |
| --- | --- |
| Node.js, Edge, hospedagem sem servidor | Só Bun, num servidor que fica ligado |
| Várias instâncias atrás de um balanceador | O suportado é [um servidor](/docs/limites) |
| Rotas paralelas e interceptadas | Não há. Um modal é um componente de tela |
| Imagem convertida na hora do pedido | Só no build, e só as do repositório |
| `opengraph-image.tsx` | Não há. Aponte para um arquivo |
| Bibliotecas que importam `next/*` | Não rodam |

## O que muda de nome

| Next.js | FluxStack |
| --- | --- |
| `app/produto/[id]/page.tsx` | `pages/produto/[id].tsx` |
| `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` | `_layout.tsx`, `_loading.tsx`, `_error.tsx`, `_not-found.tsx` |
| `<html>` e `<body>` no layout raiz | `export const document`, em `pages/_layout.tsx` |
| `app/(loja)/`, `[...resto]` | Iguais, em `pages/` |
| `params` é uma Promise | `params` já vem pronto: `params.id` |
| `<Link href>` | `<RscLink href>` |
| `useRouter().push('/x')`, `.refresh()` | `navigate('/x')` e `refresh()`, de `framework/navigation` |
| `usePathname()`, `useParams()`, `useSearchParams()` | Os mesmos nomes, de `framework/address` |
| `generateStaticParams()` | `export const staticParams` |
| `generateMetadata()` | `export const metadata`, fixo ou função |
| `export const revalidate = 60` | `export const cache = { revalidate: 60 }` |
| `export const dynamic = 'force-dynamic'` | `export const cache = false` |
| `'use cache'` e `cacheTag('x')` | `cached(fn, { key, tags })` |
| `revalidateTag`, `revalidatePath`, `redirect`, `notFound`, `after` | Os mesmos nomes |
| Partial Prerendering | [`personal()`](/docs/guias/parte-pessoal) |
| `cookies()`, `headers()` na página | `pageRequest()`, com `cache = false` |
| `cookies()` na ação | `actionRequest()` |
| `route.ts` | Uma rota Elysia em `app/server/routes/` |
| `proxy.ts` (antes, `middleware.ts`) | [`defineProxy()`](/docs/guias/regras-de-pedido), em `app/server/proxy.ts` |
| `next/image`, `next/script` | `<Image>` e `<Script>`, de `framework/` |
| `typedRoutes` | Já vem ligado |
| `NEXT_PUBLIC_` | `VITE_` |
| `npm install next@latest` | `bun update fluxstack` para uma correção. Numa versão nova, [um comando](/docs/guias/atualizar) que traz também o que mudou nos arquivos do modelo |

## O que já vem

| Aqui | No Next.js seria |
| --- | --- |
| Tempo real, com o login do site valendo | Outro serviço |
| Fila de tarefas e hora marcada | Outro serviço, ou o cron da plataforma |
| Login, sessão, "esqueci a senha" | Uma biblioteca |
| Banco com migrações | Um ORM e um banco à parte |
| API com cliente tipado e `/swagger` | `fetch` com tipos à mão, ou tRPC |

O tempo real é o motivo para escolher o FluxStack. Sem ele, a troca raramente compensa.

## Migrar, passo a passo

1. Crie o projeto com `bunx create-fluxstack loja --db sqlite --empty` e leve `lib/` para `app/server/`.
2. Troque cada `'use cache'` por [`cached`](/docs/guias/dados-e-cache).
3. Copie as páginas para `app/client/src/pages/`, com o nome novo. Tire o `await` de `params` e troque os imports de `next/link` e `next/navigation`.
4. Nas que leem cookie, login ou busca, ponha `cache = false` e use `pageRequest()` e `currentUser()`.
5. Renomeie os layouts com `_` na frente. O da raiz, `pages/_layout.tsx`, já existe: leve para ele o cabeçalho e o rodapé, sem `<html>` nem `<body>`.
6. Copie os arquivos `'use server'`. Valide com [`parseInput`](/docs/guias/formularios), e confira a sessão com `currentUser()`.
7. Cada `route.ts` vira uma [rota com schema](/docs/guias/api).
8. Os redirecionamentos do `proxy.ts` vão para o [`defineProxy`](/docs/guias/regras-de-pedido). A proteção de página, para dentro da página.
9. Cada `process.env.X` vira um campo em [`config/`](/docs/referencia/configuracao).
10. Rode `bun run build`. Ele confere os tipos e os links, monta as páginas e diz qual falhou.

Com `--empty` a tela `/entrar` não vem. Precisa dela? Crie sem essa opção e [apague os exemplos](/docs/tutorial/1-projeto#tirar-os-exemplos).

O mesmo catálogo escrito dos dois jeitos, lado a lado, está no [guia do repositório](https://github.com/FluxStackCore/FluxStack/blob/main/LLMD/guides/vindo-do-next.md).

## Desempenho medido

O mesmo app foi feito nos dois e medido em 30 de dezembro de 2026, antes da 1.26, com o FluxStack 1.25 em desenvolvimento e o Next.js 16.5.3. **Cuidado ao ler:** foi numa máquina só, com Windows, cliente e servidor em `localhost`, e quem mediu foi o próprio projeto. A comparação não foi refeita com a 1.26 nem com a 1.27. Serve de ordem de grandeza. Meça com o seu app.

| Medida | FluxStack (Bun) | Next.js (Node.js) | Next.js (Bun) |
| --- | --- | --- | --- |
| Página guardada, pedidos por segundo | 7774 | 1168 | 1769 |
| Página com 20 ms de espera, sem cache | 560 | 182 | 301 |
| JSON da API, pedidos por segundo | 10378 | 1228 | 2414 |
| JavaScript na primeira visita | 77 KB | 148 KB | 148 KB |

Na navegação em rede lenta, o Next.js foi melhor nessa medição, por buscar antes os links visíveis. O FluxStack passou a fazer isso depois.

## Fique no Next.js se

- o site é uma loja grande ou vive de conteúdo, sem nada ao vivo;
- você precisa de várias réplicas, em várias regiões;
- a hospedagem só roda Node.js;
- a equipe quer o caminho mais conhecido, com uma comunidade grande.
