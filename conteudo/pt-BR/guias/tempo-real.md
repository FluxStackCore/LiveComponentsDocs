---
titulo: Tempo real
descricao: Live Components na prática: um contador, um relógio que anda no servidor e campos de formulário.
---

Um Live Component tem duas metades: uma classe em `app/server/live/`, com o estado e as ações, e uma tela em `app/client/src/live/`, que a usa. Para começar das duas já prontas:

```bash sozinho
bun run make:component Placar
```

## Estado e ações

```ts app/server/live/LiveContador.ts
import { LiveComponent } from '@core/types/types'

export class LiveContador extends LiveComponent<typeof LiveContador.defaultState> {
  static componentName = 'LiveContador'
  static publicActions = ['somar', 'zerar'] as const
  static updatableFields = [] as const
  static defaultState = { total: 0 }

  somar() {
    this.state.total++
  }

  zerar() {
    this.state.total = 0
  }
}
```

```tsx app/client/src/live/Contador.tsx
'use client'
import { Live } from '@/core/client'
import { LiveContador } from '@server/live/LiveContador'

export function Contador() {
  const contador = Live.use(LiveContador)
  return (
    <div className="flex gap-3 p-4">
      <button disabled={!contador.$ready} onClick={() => void contador.somar()} className="botao">
        Somar: {contador.$state.total}
      </button>
      <button disabled={!contador.$ready} onClick={() => void contador.zerar()} className="botao-leve">
        Zerar
      </button>
    </div>
  )
}
```

[demo:contador]

Este contador é **só seu**. Some algumas vezes, espere um instante e recarregue a página: ele volta de onde parou. O navegador guarda o último estado, assinado pelo servidor cerca de um segundo depois da mudança.

Desligue os botões enquanto `$ready` for `false`. Uma ação chamada antes de o componente existir no servidor é recusada.

## Para um, para um grupo ou para todos

| Você quer | Use |
| --- | --- |
| Um estado por visitante | Nada: é o padrão |
| Um estado só, para todo mundo | `static singleton = true`, como na [página inicial](/) |
| Um estado por conversa, partida ou documento | Uma [sala](/docs/guias/salas) |

## O servidor também começa a conversa

Nada impede a classe de mudar o estado sozinha: por um relógio, um webhook ou outro componente.

```ts app/server/live/LiveRelogio.ts
import { LiveComponent } from '@core/types/types'

export class LiveRelogio extends LiveComponent<typeof LiveRelogio.defaultState> {
  static componentName = 'LiveRelogio'
  static publicActions = [] as const
  static updatableFields = [] as const
  static defaultState = { hora: '--:--:--' }

  private relogio?: ReturnType<typeof setInterval>

  protected override onMount() {
    this.marcar()
    this.relogio = setInterval(() => this.marcar(), 1000)
  }

  protected override onDestroy() {
    clearInterval(this.relogio)
  }

  private marcar() {
    this.state.hora = new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })
  }
}
```

[demo:relogio]

`onMount` roda quando o componente fica pronto, e pode ser `async`. O que você ligar nele, desligue em `onDestroy`.

## Campos de formulário

`$field` prende um campo ao estado. O texto vai ao servidor quando a pessoa sai do campo, e o servidor pode corrigi-lo:

```ts app/server/live/LiveFicha.ts
import { LiveComponent } from '@core/types/types'

export class LiveFicha extends LiveComponent<typeof LiveFicha.defaultState> {
  static componentName = 'LiveFicha'
  static publicActions = ['setValue'] as const // o $field usa esta ação
  static updatableFields = ['nome'] as const
  static defaultState = { nome: '' }

  protected override onStateChange({ nome }: Partial<typeof LiveFicha.defaultState>) {
    const limpo = nome?.trim().replace(/\s+/g, ' ').slice(0, 40)
    if (limpo !== undefined && limpo !== nome) this.state.nome = limpo
  }
}
```

```tsx app/client/src/live/Ficha.tsx
'use client'
import { Live } from '@/core/client'
import { LiveFicha } from '@server/live/LiveFicha'

export function Ficha() {
  const ficha = Live.use(LiveFicha)
  return (
    <label>
      Nome <input {...ficha.$field('nome', { syncOn: 'blur' })} />
    </label>
  )
}
```

[demo:ficha]

Escreva com espaços sobrando e saia do campo: quem limpa é o servidor. Para mandar enquanto a pessoa digita, use `{ syncOn: 'change', debounce: 300 }`.

> [!ATENCAO]
> `setValue` em `publicActions` deixa o navegador gravar campos direto. Sempre limite com `updatableFields`.

## Erros

Lance `LiveError` para o que é esperado. O código e o texto chegam à tela:

```ts app/server/live/LiveLoja.ts
import { LiveComponent, LiveError } from '@fluxstack/live'

export class LiveLoja extends LiveComponent<typeof LiveLoja.defaultState> {
  static componentName = 'LiveLoja'
  static publicActions = ['comprar'] as const
  static updatableFields = [] as const
  static defaultState = { estoque: 1 }

  comprar() {
    if (this.state.estoque === 0) throw new LiveError('SEM_ESTOQUE', 'Produto esgotado')
    this.state.estoque--
  }
}
```

```tsx app/client/src/live/Loja.tsx
'use client'
import { useState } from 'react'
import { isLiveError } from '@fluxstack/live-react'
import { Live } from '@/core/client'
import { LiveLoja } from '@server/live/LiveLoja'

export function Loja() {
  const loja = Live.use(LiveLoja)
  const [aviso, setAviso] = useState('')

  async function comprar() {
    try {
      await loja.comprar()
    } catch (erro) {
      setAviso(isLiveError(erro, 'SEM_ESTOQUE') ? 'Acabou!' : 'Tente de novo.')
    }
  }

  return (
    <button disabled={!loja.$ready} onClick={() => void comprar()}>
      Comprar ({loja.$state.estoque}) {aviso}
    </button>
  )
}
```

Um `Error` comum é tratado como falha: vai para o log do servidor.

## Onde pôr na página

Envolva com `<LivePage>`, que abre a conexão:

```tsx app/client/src/pages/ao-vivo.tsx
import { LivePage } from '../framework/LivePage'
import { Contador } from '../live/Contador'
import { Ficha } from '../live/Ficha'
import { Loja } from '../live/Loja'

export const title = 'Ao vivo'

export default function AoVivo() {
  return (
    <LivePage title="Ao vivo">
      <Contador />
      <Ficha />
      <Loja />
    </LivePage>
  )
}
```

O HTML já sai com o estado inicial, então a tela não começa vazia. A conexão é uma só, e continua entre as páginas. Quem não passa por uma página com Live não baixa o cliente.

> [!NOTA]
> Criou uma classe nova em `app/server/live/`? Reinicie o `bun run dev`.
