---
titulo: Login e permissões
descricao: Quem entrou, o que pode fazer, e como isso vale nas páginas, na API e no tempo real.
---

O projeto já vem com contas: criar, entrar e sair, na página `/entrar` e nas rotas `/api/auth`. Tentativas repetidas de senha são barradas. Recuperar o acesso, confirmar o e-mail e fechar o cadastro estão em [Contas completas](/docs/guias/contas).

Por padrão as contas ficam na memória e somem ao reiniciar. Para guardá-las, crie o projeto com [`--db sqlite` ou `--db postgres`](/docs/guias/banco).

## Saber quem entrou

| Onde | Como |
| --- | --- |
| Server Action | `await currentUser()`, de `@server/auth/action` |
| Página com `cache = false`, ou [parte pessoal](/docs/guias/parte-pessoal) | `await currentUser()`, de `@server/page` |
| Rota da API | `.use(auth())`, de `@server/auth`, e depois `user` |
| Live Component | `this.$auth.session` |
| Tela no navegador | `useSessionUser()`, de `hooks/useSessionUser` |

Quem entra no site **já está logado no tempo real**. Sair, em qualquer aba, vale na hora em todas.

## Só para quem entrou, ou só para um papel

Num Live Component, declare na classe:

```ts app/server/live/LivePainelDeAvisos.ts
import { LiveComponent } from '@core/types/types'

export class LivePainelDeAvisos extends LiveComponent<typeof LivePainelDeAvisos.defaultState> {
  static componentName = 'LivePainelDeAvisos'
  static singleton = true
  static publicActions = ['publicar', 'apagarTodos'] as const
  static updatableFields = [] as const
  static defaultState = { avisos: [] as string[] }

  static auth = { required: true } // para abrir o componente
  static actionAuth = { apagarTodos: { roles: ['admin'] } } // para esta ação

  publicar({ texto }: { texto: string }) {
    const limpo = String(texto).trim().slice(0, 200)
    if (limpo) this.state.avisos = [...this.state.avisos.slice(-19), limpo]
  }

  apagarTodos() {
    this.state.avisos = []
  }
}
```

```tsx app/client/src/live/PainelDeAvisos.tsx
'use client'
import { Live } from '@/core/client'
import { LivePainelDeAvisos } from '@server/live/LivePainelDeAvisos'

export function PainelDeAvisos() {
  const painel = Live.use(LivePainelDeAvisos)
  if (painel.$errorCode === 'AUTH_DENIED') return <p>Entre na sua conta para ver os avisos.</p>
  return (
    <div>
      <button disabled={!painel.$ready} onClick={() => void painel.publicar({ texto: 'Reunião às 15h' })}>
        Publicar
      </button>
      <ul>
        {painel.$state.avisos.map((aviso, i) => (
          <li key={i}>{aviso}</li>
        ))}
      </ul>
    </div>
  )
}
```

Numa página, confira no começo:

```tsx app/client/src/pages/admin.tsx
import { currentUser } from '@server/page'
import { notFound } from '../framework/control-flow'

export const title = 'Administração'
export const nav = false
export const cache = false

export default async function Admin() {
  const pessoa = await currentUser()
  if (!pessoa?.getRoles?.().includes('admin')) notFound()
  return <h1 className="p-10 text-3xl text-white">Só administradores leem isto</h1>
}
```

## Dar um papel a alguém

O primeiro administrador sai de um comando: [`bun run cli make:admin`](/docs/guias/contas#o-primeiro-administrador).

Para outro papel, com banco, ele é a coluna `role` da tabela `users`. Mude com `setRole`, que também atualiza as telas que a pessoa tem abertas:

```ts scripts/virar-moderador.ts
import { db } from '@server/db'
import { setRole } from '@server/db/accounts'

const email = process.argv[2] ?? ''
const conta = db().query<{ id: number }, [string]>('SELECT id FROM users WHERE email = ?').get(email)
if (!conta) throw new Error(`Não há conta com o e-mail "${email}"`)
await setRole(conta.id, 'moderador')
console.log(`${email} agora é moderador`)
```

```bash sozinho
bun scripts/virar-moderador.ts ana@exemplo.com
```

Rodando assim, fora do servidor, as telas abertas levam até um minuto para saber. Quem perde o papel sai do componente protegido, e volta sozinho se o receber de novo.

## "Só o dono pode"

Regra que depende do registro fica **dentro** da ação, com o id de quem chamou:

```ts app/server/live/LiveAnotacao.ts
import { LiveComponent, LiveError } from '@fluxstack/live'

const donos = new Map([[1, '1']]) // anotação → id da conta; no seu app, o banco

export class LiveAnotacao extends LiveComponent<typeof LiveAnotacao.defaultState> {
  static componentName = 'LiveAnotacao'
  static publicActions = ['apagar'] as const
  static updatableFields = [] as const
  static auth = { required: true }
  static defaultState = { apagada: false }

  apagar({ id }: { id: number }) {
    if (donos.get(id) !== this.$auth.session?.id) throw new LiveError('SEM_PERMISSAO', 'Esta anotação não é sua.')
    this.state.apagada = true
  }
}
```

> [!ATENCAO]
> Num `singleton`, `this.$auth` é de quem abriu o componente **primeiro**. Para saber quem chamou, use o segundo parâmetro da ação: `apagar(dados, { auth })`.

## Sessão

A sessão vence depois de duas horas sem uso (`SESSION_LIFETIME`), e no máximo em sete dias (`SESSION_MAX_LIFETIME`). Trocar a senha encerra as sessões nos outros aparelhos.

Para um app de celular ou um script, `AUTH_DEFAULT_GUARD=token` faz as rotas de login devolverem um token, usado em `Authorization: Bearer`.
