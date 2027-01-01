import type { ComponentProps } from 'react'
import { LiveShell } from '../framework/LiveShell'
import { Roda } from './Roda'

/** A roda com a conexão em volta: o que o <LivePage> faz, num arquivo que o navegador baixa depois. */
export default function RodaAoVivo(props: ComponentProps<typeof Roda>) {
  return (
    <LiveShell ssr preload={[]}>
      <Roda {...props} />
    </LiveShell>
  )
}
