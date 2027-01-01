---
titulo: 5. Tempo real
descricao: Perguntas e votos que aparecem na hora para quem está no evento.
---

Chegou a parte que dá nome ao app. Uma pergunta enviada precisa aparecer em todas as telas, sem ninguém recarregar.

No FluxStack isso é um **Live Component**: uma classe no servidor com um estado. Quando o estado muda, as telas mudam. Como cada pergunta tem um `id`, só a que mudou viaja.

## Perguntas no banco

```ts app/server/perguntas.ts
import { cached, revalidateTag } from '@server/cache'
import { db } from '@server/db'

export interface Pergunta {
  id: number
  texto: string
  autor: string
  votos: number
  respondida: boolean
}

type Linha = Omit<Pergunta, 'respondida'> & { respondida: number }

/** As mais votadas primeiro; as respondidas vão para o fim. */
export const listarPerguntas = cached(
  async (eventoId: number): Promise<Pergunta[]> =>
    db()
      .query<Linha, [number]>(
        `SELECT perguntas.id, texto, respondida, users.name AS autor,
           (SELECT COUNT(*) FROM votos WHERE pergunta_id = perguntas.id) AS votos
         FROM perguntas JOIN users ON users.id = autor_id
         WHERE evento_id = ? ORDER BY respondida, votos DESC, perguntas.id LIMIT 200`,
      )
      .all(eventoId)
      .map((linha) => ({ ...linha, respondida: linha.respondida === 1 })),
  { key: 'perguntas', tags: (eventoId) => [`perguntas:${eventoId}`] },
)

export async function criarPergunta(eventoId: number, autorId: number, texto: string) {
  db().query('INSERT INTO perguntas (evento_id, autor_id, texto) VALUES (?, ?, ?)').run(eventoId, autorId, texto)
  await revalidateTag(`perguntas:${eventoId}`)
}

/** Vota; se a pessoa já tinha votado, tira o voto. */
export async function alternarVoto(eventoId: number, perguntaId: number, pessoaId: number) {
  const existe = db().query('SELECT 1 FROM perguntas WHERE id = ? AND evento_id = ?').get(perguntaId, eventoId)
  if (!existe) return
  const { changes } = db()
    .query('DELETE FROM votos WHERE pergunta_id = ? AND pessoa_id = ?')
    .run(perguntaId, pessoaId)
  if (changes === 0) db().query('INSERT INTO votos (pergunta_id, pessoa_id) VALUES (?, ?)').run(perguntaId, pessoaId)
  await revalidateTag(`perguntas:${eventoId}`)
}
```

## Uma sala por evento

Quem está no evento 1 não deve receber as perguntas do evento 2. Uma **sala** junta só quem interessa:

```ts app/server/live/rooms/EventoRoom.ts
import { LiveRoom } from '@fluxstack/live'

export class EventoRoom extends LiveRoom<Record<string, never>, Record<string, never>, { mudou: null }> {
  static roomName = 'evento'
  static presence = true // guarda quem está na sala
  static defaultState = {}
  static defaultMeta = {}
}
```

`mudou` é o aviso que os componentes da sala mandam uns aos outros. `presence` mantém a lista de quem está nela: uma entrada por pessoa, mesmo com várias abas.

## O componente no servidor

```ts app/server/live/LivePerguntas.ts
import { LiveComponent, LiveError } from '@fluxstack/live'
import { alternarVoto, criarPergunta, listarPerguntas, type Pergunta } from '@server/perguntas'
import { EventoRoom } from './rooms/EventoRoom'

export class LivePerguntas extends LiveComponent<typeof LivePerguntas.defaultState> {
  static componentName = 'LivePerguntas'
  static publicActions = ['perguntar', 'votar'] as const
  static updatableFields = [] as const
  static mountFields = ['eventoId', 'perguntas'] as const
  static defaultState = { eventoId: 0, perguntas: [] as Pergunta[] }

  protected override async onMount() {
    this.sala().on('mudou', () => this.atualizar())
    await this.sala().join()
    await this.atualizar()
  }

  async perguntar({ texto }: { texto: string }) {
    const limpo = String(texto).trim()
    if (!limpo || limpo.length > 200) throw new LiveError('TEXTO', 'Escreva uma pergunta de até 200 letras.')
    await criarPergunta(this.state.eventoId, this.pessoa(), limpo)
    this.avisar()
  }

  async votar({ id }: { id: number }) {
    await alternarVoto(this.state.eventoId, Number(id), this.pessoa())
    this.avisar()
  }

  private sala() {
    return this.$room(EventoRoom, String(this.state.eventoId))
  }

  private avisar() {
    this.sala().emit('mudou', null, { includeSelf: true })
  }

  private pessoa(): number {
    const { session } = this.$auth
    if (!session) throw new LiveError('SEM_LOGIN', 'Entre na sua conta para participar.')
    return Number(session.id)
  }

  private async atualizar() {
    this.state.perguntas = await listarPerguntas(this.state.eventoId)
  }
}
```

Vale ler com calma, porque é o coração do app:

- **`publicActions`** lista o que o navegador pode chamar. O resto da classe ele não alcança.
- **`updatableFields = []`** impede que alguém escreva no estado direto. **`mountFields`** abre uma exceção só ao montar: a tela diz de qual evento é e o que já está mostrando. Logo depois, `atualizar()` troca as perguntas pelas do banco.
- **`includeSelf`** faz o aviso chegar também a quem o mandou. Sem ele, `emit` avisa só os **outros**, e quem votou não veria o próprio voto.
- **`$auth`** é quem entrou no site. Você não precisa ligar nada: o login do capítulo 4 já vale aqui.
- **`LiveError`** é o erro esperado, e a mensagem chega à tela. Um `Error` comum vai para o log do servidor, como falha.

## A tela

```tsx app/client/src/live/Perguntas.tsx
'use client'
import { useState, type FormEvent } from 'react'
import { Live } from '@/core/client'
import { LivePerguntas } from '@server/live/LivePerguntas'
import type { EventoRoom } from '@server/live/rooms/EventoRoom'
import type { Pergunta } from '@server/perguntas'
import { RscLink } from '../framework/RscLink'
import { useSessionUser } from '../hooks/useSessionUser'

export function Perguntas({ eventoId, perguntas }: { eventoId: number; perguntas: Pergunta[] }) {
  const live = Live.use(LivePerguntas, { initialState: { eventoId, perguntas } })
  const presentes = live.$room<EventoRoom>(`evento:${eventoId}`).presence
  const pessoa = useSessionUser()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')

  async function tentar(acao: () => Promise<unknown>) {
    setErro('')
    try {
      await acao()
    } catch (motivo) {
      setErro(motivo instanceof Error ? motivo.message : 'Não deu certo. Tente de novo.')
    }
  }

  function enviar(evento: FormEvent) {
    evento.preventDefault()
    void tentar(async () => {
      await live.perguntar({ texto })
      setTexto('')
    })
  }

  return (
    <section className="mt-6">
      <p className="text-gray-400">Pessoas aqui agora: {presentes.length}</p>
      {pessoa ? (
        <form onSubmit={enviar} className="mt-4 flex gap-3">
          <input
            value={texto}
            onChange={({ target }) => setTexto(target.value)}
            aria-label="Sua pergunta"
            placeholder="Escreva sua pergunta"
            className="input-theme flex-1"
          />
          <button disabled={!live.$ready} className="btn-theme">
            Perguntar
          </button>
        </form>
      ) : (
        <p className="mt-4 text-gray-300">
          <RscLink href="/entrar" className="underline">
            Entre na sua conta
          </RscLink>{' '}
          para perguntar e votar.
        </p>
      )}
      {erro && (
        <p role="alert" className="mt-3 text-red-400">
          {erro}
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {live.$state.perguntas.map(({ id, texto: pergunta, autor, votos, respondida }) => (
          <li key={id} className="flex items-center gap-4 rounded-lg border border-white/10 px-4 py-3">
            <button
              disabled={!live.$ready || !pessoa}
              onClick={() => void tentar(() => live.votar({ id }))}
              aria-label={`Votar em: ${pergunta}`}
              className="btn-theme-outline"
            >
              ▲ {votos}
            </button>
            <p className={respondida ? 'text-gray-500 line-through' : 'text-white'}>
              {pergunta} <span className="text-gray-400">({autor})</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
```

`Live.use` devolve o estado em `$state` e as ações como funções, com os tipos da classe. `$ready` fica `true` quando dá para chamar as ações. `$room(...).presence` é a lista de quem está na sala, e a tela se atualiza quando ela muda.

## Juntar na página

```tsx app/client/src/pages/eventos/[id].tsx
import { buscarEvento } from '@server/eventos'
import { listarPerguntas } from '@server/perguntas'
import { notFound } from '../../framework/control-flow'
import { LivePage } from '../../framework/LivePage'
import type { PageProps, RouteParams } from '../../framework/routes'
import { Perguntas } from '../../live/Perguntas'

type Params = RouteParams<'eventos/[id]'>

export const title = async ({ id }: Params) => (await buscarEvento(Number(id)))?.titulo ?? 'Evento'

export default async function PaginaDoEvento({ params }: PageProps<'eventos/[id]'>) {
  const evento = await buscarEvento(Number(params.id))
  if (!evento) notFound()
  return (
    <LivePage title={evento.titulo} description={`com ${evento.dono}`}>
      <Perguntas eventoId={evento.id} perguntas={await listarPerguntas(evento.id)} />
    </LivePage>
  )
}
```

`LivePage` abre a conexão. As perguntas já vão escritas no HTML, então a página aparece completa mesmo antes de conectar.

## Confira

- Abra o mesmo evento em dois navegadores, com duas contas. O contador mostra duas pessoas.
- Mande uma pergunta em um: ela aparece no outro.
- Vote nos dois: a mais votada sobe. Votar de novo tira o voto.
