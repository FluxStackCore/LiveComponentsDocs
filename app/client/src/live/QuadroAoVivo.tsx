'use client'
// O quadro com a conexão dele: o pedaço que QuadroQuandoPerto só busca quando vai ser visto.
import type { ComponentProps } from 'react'
import { LiveShell } from '../framework/LiveShell'
import { Quadro } from './Quadro'

export default function QuadroAoVivo(props: ComponentProps<typeof Quadro>) {
  return (
    <LiveShell ssr preload={[]}>
      <Quadro {...props} />
    </LiveShell>
  )
}
