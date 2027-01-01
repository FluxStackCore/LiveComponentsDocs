// O que o servidor conta a cada tela. Ela aplica a mudança com a mesma função que ele: assim ele não refaz, nem compara,
// milhares de notas para cada pessoa da sala.
import { type Faixa, type Mudanca, mudarMusica, type Musica, type Troca } from './musica'

/** Cada uma tem `v` uma a mais que a anterior: se faltar alguma, a tela sabe. */
export interface Novidade {
  v: number
  faixas?: Troca<Faixa>
  mudanca?: Mudanca
  /** Trocaram a música inteira. */
  musica?: Musica
}
/** A música como ela está na versão `v`. */
export interface Retrato {
  v: number
  musica: Musica
}

export function aplicarNovidade(antes: Musica, { musica, faixas, mudanca }: Omit<Novidade, 'v'>): Musica {
  if (musica) return musica
  const todas = new Map(antes.faixas.map((faixa) => [faixa.id, faixa]))
  for (const id of faixas?.tirar ?? []) todas.delete(id)
  for (const faixa of faixas?.por ?? []) todas.set(faixa.id, faixa)
  const base = faixas ? { ...antes, faixas: [...todas.values()] } : antes
  return mudarMusica(base, mudanca ?? {})?.musica ?? base
}
