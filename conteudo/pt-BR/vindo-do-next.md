---
titulo: Vindo do Next.js
descricao: O que é igual, o que muda de nome e quando ficar no Next.js.
---

Se você usa o App Router, já conhece a maior parte: Server Components, Server Actions, `revalidateTag`, um arquivo por endereço. O que muda é o tempo real, que vem junto, e o servidor, que é um só e é seu.

## O que muda de nome

| Next.js | FluxStack |
| --- | --- |
| `app/produto/[id]/page.tsx` | `pages/produto/[id].tsx` |
| `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx` | `_layout.tsx`, `_loading.tsx`, `_error.tsx`, `_not-found.tsx` |
| `app/(loja)/` | `pages/(loja)/` |
| `[...resto]` | `[...resto]` |
| `<Link href>` | `<RscLink href>` |
| `generateStaticParams()` | `export const staticParams` |
| `export const metadata`, `generateMetadata()` | `export const metadata`, fixo ou função |
| `export const revalidate = 60` | `export const cache = { revalidate: 60 }` |
| `export const dynamic = 'force-dynamic'` | `export const cache = false` |
| `unstable_cache(fn)` ou `'use cache'` | `cached(fn)` |
| `revalidateTag`, `revalidatePath`, `redirect`, `notFound` | Os mesmos nomes |
| `cookies()`, `headers()` na página | `pageRequest()`, com `cache = false` |
| `cookies()` na ação | `actionRequest()` |
| `after()` | `after()` |
| `route.ts` | Uma rota Elysia em `app/server/routes/` |
| `middleware.ts` | Um plugin, ou a conferência dentro da página e da ação |
| `next/image` | `<Image>`, com os tamanhos gerados no build |
| `NEXT_PUBLIC_` | `VITE_` |

## O que se comporta diferente

- **`params` não é uma Promise.** Use `params.id` direto.
- **Toda página é guardada, a não ser que você diga o contrário.** No Next.js, ler um cookie torna a página dinâmica sem avisar. Aqui, dá erro até você escrever `cache = false`.
- **O framework fica no seu projeto**, em `core/`, e não em `node_modules`. Dá para ler e depurar. Atualizar é um merge, que um comando faz: veja [Atualizar](/docs/guias/atualizar).
- **A API tem cliente tipado.** `api.tarefas.get()` conhece a resposta da rota, sem gerar código.
- **Roda no Bun**, e não no Node.js.

## O que você ganha

No Next.js, tempo real pede outro serviço ou um servidor próprio. Aqui é uma classe no mesmo processo, com o login do site já valendo. É o motivo para escolher o FluxStack; sem ele, a troca raramente compensa.

## O que você perde

- Vários servidores atrás de um balanceador. O suportado aqui é [um servidor](/docs/limites).
- Edge, renderização parcial, rotas paralelas e interceptadas.
- Imagem redimensionada na hora do pedido.
- Hospedagem de um clique, e uma comunidade grande com resposta para quase tudo.

## Desempenho medido

O mesmo app foi feito nos dois e medido em 30 de dezembro de 2026, com a versão em desenvolvimento do FluxStack 1.25 e o Next.js 16.5.3. **Cuidado ao ler:** foi numa máquina só, com Windows, cliente e servidor em `localhost`, e quem mediu foi o próprio projeto. Serve de ordem de grandeza. Meça com o seu app.

| Medida | FluxStack (Bun) | Next.js (Node.js) | Next.js (Bun) |
| --- | --- | --- | --- |
| Página guardada, pedidos por segundo | 7774 | 1168 | 1769 |
| Página com 20 ms de espera, sem cache | 560 | 182 | 301 |
| JSON da API, pedidos por segundo | 10378 | 1228 | 2414 |
| JavaScript na primeira visita | 77 KB | 148 KB | 148 KB |

Na navegação em rede lenta, o Next.js foi melhor nessa medição, por buscar antes os links visíveis. O FluxStack passou a fazer isso depois, e a comparação não foi refeita.

## Fique no Next.js se

- o site é uma loja grande ou vive de conteúdo, sem nada ao vivo;
- você precisa de várias réplicas, em várias regiões;
- a hospedagem só roda Node.js;
- a equipe quer o caminho mais conhecido.
