---
titulo: Cache
descricao: O que cada opção guarda, por quanto tempo, e como descartar.
---

Guia com exemplos: [Dados e cache](/docs/guias/dados-e-cache).

## Na página

| `export const cache =` | O que acontece |
| --- | --- |
| Nada | Guarda por `RSC_CACHE_TTL` segundos (60) |
| `{ tags: ['x'] }` | Guarda até `revalidateTag('x')` |
| `{ tags: ({ id }) => ['x:' + id] }` | O mesmo, com a tag tirada do endereço |
| `{ revalidate: 120 }` | Guarda por 120 segundos, e mais 60 enquanto refaz |
| `false` | Monta para cada pessoa e nunca guarda |

A página soma as tags dos dados que leu com `cached`, e fica com o menor prazo entre eles.

Quem recebe a cópia:

| A página | Sem login | Com login, `Authorization` ou `?busca` |
| --- | --- | --- |
| Declara `cache = { tags }` ou `{ revalidate }` | Cópia | Cópia |
| Não declara | Cópia | Montada a cada pedido, com o mesmo conteúdo |
| `cache = false` | Montada | Montada, enxergando a pessoa |

Em desenvolvimento, nenhuma página é guardada.

`RSC_CACHE_SWR` (60) é quanto tempo a cópia vencida ainda serve, enquanto a página é refeita por trás. Com `0`, o prazo é exato.

## personal

`personal(nome, Componente)`, de `framework/personal`, marca um pedaço que é de cada pessoa dentro de uma página guardada. Recebe dados simples e um `fallback`. [Guia](/docs/guias/parte-pessoal).

Uma página com `personal` não fica na CDN. Dentro de `cachedComponent` ou `cached`, ele dá erro.

## cached

De `@server/cache`. Guarda o resultado de uma função.

| Opção | O que é |
| --- | --- |
| `key` | Obrigatória e única. Os argumentos entram na conta |
| `tags` | Lista, ou função dos argumentos. Sem prazo |
| `revalidate` | Prazo em segundos |

- Chamadas ao mesmo tempo fazem um cálculo só.
- Um erro não é guardado.
- Aceita dados simples, `Date`, `Map`, `Set` e `bigint`. Instância de classe dá erro.
- Crie no topo do módulo. O que é guardado é de **todos**.

`cachedComponent`, de `@server/cache/component`, faz o mesmo com um pedaço de página. As propriedades são a chave.

## Descartar

| Função | O que descarta |
| --- | --- |
| `await revalidateTag('x')` | Os dados e as páginas com a tag |
| `await revalidatePath('/x')` | A página, em todos os idiomas. Não descarta o que `cached` guardou |

Valem para o processo que chamou. Um script à parte não alcança o servidor.

`onRevalidate(tags, fn)`, também de `@server/cache`, roda `fn` quando alguém invalida uma das tags. Devolve uma função que para de ouvir. [Exemplo](/docs/guias/dados-e-cache#avisar-quem-ja-esta-com-a-tela-aberta).

## Onde fica guardado

Na memória, até 32 MB (`CACHE_MAX_BYTES`): o que foi usado há mais tempo sai primeiro. Em `app/server/index.ts`, `setRscCacheDriver` troca o lugar. O projeto traz `MemoryCacheDriver`, `FileCacheDriver` e `HybridCacheDriver`, este com índice na memória, conteúdo em disco e teto opcional (`maxEntries`).

## Páginas do build

As de endereço fixo e as de `staticParams` saem prontas do `bun run build`. Logo que o servidor liga, ele as monta de novo em segundo plano, porque o dado pode ter mudado.
