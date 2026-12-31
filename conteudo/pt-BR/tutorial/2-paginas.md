---
titulo: 2. Páginas
descricao: Um arquivo por endereço, endereços com parte variável e uma tela para o que não existe.
---

Uma página é um arquivo em `app/client/src/pages/` que exporta um componente. O nome do arquivo é o endereço.

## A lista de eventos

Por enquanto os eventos ficam escritos à mão. Crie um arquivo para eles no servidor:

```ts app/server/eventos.ts
export interface Evento {
  id: number
  titulo: string
  dono: string
}

const EVENTOS: Evento[] = [
  { id: 1, titulo: 'Aula de segunda', dono: 'Ana' },
  { id: 2, titulo: 'Palestra de abertura', dono: 'Bruno' },
]

export const listarEventos = () => EVENTOS

export const buscarEvento = (id: number) => EVENTOS.find((evento) => evento.id === id)
```

E mostre a lista na página inicial:

```tsx app/client/src/pages/index.tsx
import { listarEventos } from '@server/eventos'
import { RscLink } from '../framework/RscLink'

export const title = 'Plateia'
export const nav = 'Início'
export const description = 'Perguntas ao vivo para aulas e palestras.'

export default async function Inicio() {
  const eventos = await listarEventos()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Plateia</h1>
      <p className="mt-2 text-gray-400">Perguntas ao vivo para aulas e palestras.</p>
      <ul className="mt-6 space-y-3">
        {eventos.map(({ id, titulo, dono }) => (
          <li key={id}>
            <RscLink
              href={`/eventos/${id}`}
              className="block rounded-lg border border-white/10 px-4 py-3 text-white hover:bg-white/10"
            >
              {titulo} <span className="text-gray-400">com {dono}</span>
            </RscLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
```

Repare que a página chama `listarEventos()` direto. Ela é um **server component**: roda no servidor, e o navegador recebe só o HTML pronto. Por isso pode ser `async` e ler o que quiser, sem rota nem `fetch`.

`RscLink` troca de página sem recarregar.

## Um endereço para cada evento

Colchetes no nome do arquivo são a parte que varia. `eventos/[id].tsx` atende `/eventos/1`, `/eventos/2` e assim por diante:

```tsx app/client/src/pages/eventos/[id].tsx
import { buscarEvento } from '@server/eventos'
import { notFound } from '../../framework/control-flow'
import type { PageProps, RouteParams } from '../../framework/routes'

type Params = RouteParams<'eventos/[id]'>

export const title = async ({ id }: Params) => (await buscarEvento(Number(id)))?.titulo ?? 'Evento'

export default async function PaginaDoEvento({ params }: PageProps<'eventos/[id]'>) {
  const evento = await buscarEvento(Number(params.id))
  if (!evento) notFound()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">{evento.titulo}</h1>
      <p className="mt-2 text-gray-400">com {evento.dono}</p>
    </div>
  )
}
```

`PageProps<'eventos/[id]'>` diz ao TypeScript que existe `params.id`. Se você errar o nome, ele avisa.

## Quando não existe

`notFound()` responde 404 e mostra o `_not-found.tsx` mais próximo. Arquivos que começam com `_` são telas especiais, e não endereços:

```tsx app/client/src/pages/_not-found.tsx
import { RscLink } from '../framework/RscLink'

export default function NaoEncontrada() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-semibold text-white">Não encontramos esta página</h1>
      <RscLink href="/" className="mt-4 inline-block text-gray-300 underline">
        Ver os eventos
      </RscLink>
    </div>
  )
}
```

## Confira

- A página inicial lista dois eventos, e cada um abre a sua página.
- `/eventos/99` mostra "Não encontramos esta página".

Quer mais? O guia [Páginas e rotas](/docs/guias/paginas) mostra molduras, telas de carregamento e grupos.
