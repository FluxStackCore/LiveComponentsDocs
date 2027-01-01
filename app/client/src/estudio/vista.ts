// A música como esta tela a vê: a que o servidor contou, com as mudanças daqui que ele ainda não contou por cima.
import { DADOS, LIMITES, type Mudanca, type Musica } from '@shared/estudio/musica'
import { aplicarNovidade, type Novidade, type Retrato } from '@shared/estudio/novidade'

export interface Pendente {
  id: number
  mudar: (musica: Musica) => Musica
  /** O que se via antes e depois dela, para não refazer a conta enquanto nada chega. */
  de: Musica
  para: Musica
  /** A versão em que o servidor a pôs. `null`: ele ainda não respondeu. */
  v: number | null
}
export interface Vista {
  /** A versão de `servidor`. -1: a música ainda não chegou. */
  v: number
  servidor: Musica
  /** Novidades que não servem ainda: chegaram antes da música, ou falta uma no meio. */
  adiantadas: readonly Novidade[]
  pendentes: readonly Pendente[]
  mostrada: Musica
}

const VAZIA: Musica = { ...DADOS, faixas: [], padroes: [], blocos: [], secoes: [], notas: [] }
export const vistaVazia = (): Vista => ({ v: -1, servidor: VAZIA, adiantadas: [], pendentes: [], mostrada: VAZIA })

function desenhar(vista: Vista): Vista {
  let mostrada = vista.servidor
  const pendentes: Pendente[] = []
  for (const pendente of vista.pendentes) {
    if (pendente.v !== null && pendente.v <= vista.v) continue
    const para = pendente.de === mostrada ? pendente.para : pendente.mudar(mostrada)
    pendentes.push({ ...pendente, de: mostrada, para })
    mostrada = para
  }
  return { ...vista, pendentes, mostrada }
}

function avancar(vista: Vista): Vista {
  if (vista.v < 0) return vista
  let { v, servidor } = vista
  const adiantadas: Novidade[] = []
  for (const novidade of vista.adiantadas.toSorted((a, b) => a.v - b.v)) {
    if (novidade.v <= v) continue
    // A música inteira não precisa das anteriores.
    if (novidade.v === v + 1 || novidade.musica) {
      servidor = aplicarNovidade(servidor, novidade)
      v = novidade.v
      adiantadas.length = 0
    } else adiantadas.push(novidade)
  }
  return desenhar({ ...vista, v, servidor, adiantadas })
}

export const receber = (vista: Vista, novidade: Novidade): Vista =>
  avancar({ ...vista, adiantadas: [...vista.adiantadas, novidade] })

/** A música inteira, ao entrar ou quando faltou uma novidade. */
export const recomecar = (vista: Vista, { v, musica }: Retrato): Vista =>
  v > vista.v ? avancar({ ...vista, v, servidor: musica }) : vista

/** Perdeu-se uma novidade: é preciso pedir a música inteira. */
export const faltou = ({ v, adiantadas }: Vista) => v >= 0 && adiantadas.length > 0

export const mostrar = (vista: Vista, id: number, mudar: Pendente['mudar'], para = mudar(vista.mostrada)): Vista =>
  desenhar({ ...vista, pendentes: [...vista.pendentes, { id, mudar, de: vista.mostrada, para, v: null }] })

/** O servidor pôs a mudança na versão `v`: ela sai daqui quando a novidade chegar, para a tela não piscar. */
export const aceitar = (vista: Vista, id: number, v: number): Vista =>
  desenhar({ ...vista, pendentes: vista.pendentes.map((um) => (um.id === id ? { ...um, v } : um)) })

export const esquecer = (vista: Vista, id: number): Vista =>
  desenhar({ ...vista, pendentes: vista.pendentes.filter((um) => um.id !== id) })

/**
 * Uma mudança grande vai em partes de `LIMITES.porVez` notas. Padrões e blocos seguem na primeira, e cada parte tira
 * tanto quanto põe: nenhuma passa do limite no meio do caminho.
 */
export function emPartes({ notas, ...resto }: Mudanca): Mudanca[] {
  const { por = [], tirar = [] } = notas ?? {}
  const postas = new Set(por.map(({ id }) => id))
  const saem = tirar.filter((id) => !postas.has(id))
  const quantas = Math.max(1, Math.ceil(Math.max(por.length, saem.length) / LIMITES.porVez))
  return Array.from({ length: quantas }, (_, k) => {
    const corte = [k * LIMITES.porVez, (k + 1) * LIMITES.porVez] as const
    const parte = { por: por.slice(...corte), tirar: saem.slice(...corte) }
    const comNotas = parte.por.length + parte.tirar.length > 0
    return { ...(k === 0 ? resto : {}), ...(comNotas ? { notas: parte } : {}) }
  })
}
