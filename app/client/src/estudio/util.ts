'use client'
import { type CSSProperties, useRef } from 'react'
import { useAtual } from './useAtual'

/** Variáveis de CSS na prop `style`, que o React aceita e o tipo dela não conhece. */
export const variaveis = (valores: Record<`--${string}`, string | number>) => valores as CSSProperties

/** Chama no máximo uma vez por intervalo, e sempre com o último valor. */
export function useAcalmado<A>(chamar: (valor: A) => void, ms = 60) {
  const ultimo = useAtual(chamar)
  const espera = useRef<{ relogio: ReturnType<typeof setTimeout>; valor: A; mudou: boolean }>(undefined)
  return (valor: A) => {
    if (espera.current) {
      espera.current.valor = valor
      espera.current.mudou = true
      return
    }
    ultimo.current(valor)
    const abrir = () => {
      const atual = espera.current
      espera.current = undefined
      if (!atual?.mudou) return
      ultimo.current(atual.valor)
      espera.current = { relogio: setTimeout(abrir, ms), valor: atual.valor, mudou: false }
    }
    espera.current = { relogio: setTimeout(abrir, ms), valor, mudou: false }
  }
}
