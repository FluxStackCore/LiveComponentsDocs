---
titulo: Comece aqui
descricao: Em cinco minutos, um projeto no ar e uma votação que muda na tela de todo mundo.
---

Você precisa só do [Bun](https://bun.sh/docs/installation), versão 1.2 ou mais nova.

## 1. Criar o projeto

```bash
bunx create-fluxstack meu-app
cd meu-app
bun run dev
```

Se o terminal perguntar como montar as páginas, escolha **SSR**, que é o padrão.

Abra `http://localhost:3000`. É um app de exemplo com contadores, chat, formulário, login e blog. A API está documentada em `http://localhost:3000/swagger`.

## 2. Criar uma página

Cada arquivo em `app/client/src/pages/` é um endereço. Crie este:

```tsx app/client/src/pages/ola.tsx
export const title = 'Olá'

export default function Ola() {
  return <h1 className="p-10 text-3xl text-white">Montado no servidor às {new Date().toLocaleTimeString('pt-BR')}</h1>
}
```

Abra `/ola`. Ela já está no menu também. A página roda no servidor e chega pronta: nenhum JavaScript seu foi para o navegador.

## 3. Uma votação ao vivo

Café ou chá? Todo mundo vota, e todo mundo vê os números mudarem. São três arquivos.

**No servidor fica o estado.** Mudar um campo já avisa as telas:

```ts app/server/live/LiveEnquete.ts
import { LiveComponent } from '@core/types/types'

export class LiveEnquete extends LiveComponent<typeof LiveEnquete.defaultState> {
  static componentName = 'LiveEnquete'
  static singleton = true // uma só, para todo mundo
  static publicActions = ['votar'] as const // só isto pode ser chamado pelo navegador
  static updatableFields = [] as const // nenhum campo pode ser escrito de fora
  static defaultState = { cafe: 0, cha: 0 }

  votar({ opcao }: { opcao: 'cafe' | 'cha' }) {
    if (opcao === 'cafe') this.state.cafe++
    else this.state.cha++
  }
}
```

**A tela usa a classe como um hook:**

```tsx app/client/src/live/Enquete.tsx
'use client'
import { Live } from '@/core/client'
import { LiveEnquete } from '@server/live/LiveEnquete'

export function Enquete() {
  const enquete = Live.use(LiveEnquete)
  const { cafe, cha } = enquete.$state
  return (
    <div className="flex gap-3">
      <button className="btn-theme" disabled={!enquete.$ready} onClick={() => enquete.votar({ opcao: 'cafe' })}>
        Café: {cafe}
      </button>
      <button className="btn-theme" disabled={!enquete.$ready} onClick={() => enquete.votar({ opcao: 'cha' })}>
        Chá: {cha}
      </button>
    </div>
  )
}
```

**E a página junta tudo:**

```tsx app/client/src/pages/enquete.tsx
import { LivePage } from '../framework/LivePage'
import { Enquete } from '../live/Enquete'

export const title = 'Enquete'

export default function PaginaDaEnquete() {
  return (
    <LivePage title="Café ou chá?">
      <Enquete />
    </LivePage>
  )
}
```

Reinicie o `bun run dev`, para o servidor conhecer a classe nova. Abra `/enquete` em duas janelas e vote.

> [!NOTA]
> Esta votação mora na memória e recomeça quando a última pessoa sai. Para guardar os votos, grave-os no [banco](/docs/guias/banco) dentro da ação.

## O que aconteceu

- **Você não escreveu rota, `fetch` nem código de conexão.** Chamar `votar` no navegador roda o método no servidor.
- **Só o campo que mudou viaja.** Um voto em café manda o novo `cafe`, e não o estado inteiro.
- **Os tipos são os da classe.** Escreva `votarr` no botão e o TypeScript reclama.
- **O código dos métodos não sai do servidor.** O navegador recebe só o nome, o estado inicial e a lista de ações.

## Próximo passo

- Quer aprender fazendo? O [tutorial](/docs/tutorial/1-projeto) constrói um app inteiro.
- Quer entender primeiro? Leia [Como funciona](/docs/como-funciona).
- Já usa Next.js? Veja [o que muda](/docs/vindo-do-next).
