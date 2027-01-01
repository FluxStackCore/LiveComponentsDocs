'use client'
import { type RefObject, useInsertionEffect, useRef } from 'react'

/** O valor da última renderização, para ler dentro de um evento ou de um relógio sem montá-los de novo. */
export function useAtual<T>(valor: T): RefObject<T> {
  const ref = useRef(valor)
  useInsertionEffect(() => {
    ref.current = valor
  })
  return ref
}
