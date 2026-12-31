// As demonstrações que uma página de conteúdo pode mostrar com [demo:nome].
import type { ComponentType } from 'react'
import { LivePage } from '../framework/LivePage'
import { Contador } from '../live/Contador'
import { Conversa } from '../live/Conversa'
import { Cursores } from '../live/Cursores'
import { Envio } from '../live/Envio'
import { Ficha } from '../live/Ficha'
import { Latencia } from '../live/Latencia'
import { Relogio } from '../live/Relogio'
import { getT, type TextsOf } from '../messages'

const DEMOS: Record<string, ComponentType<{ textos: TextsOf<'demos'> }>> = {
  contador: Contador,
  conversa: Conversa,
  cursores: Cursores,
  envio: Envio,
  latencia: Latencia,
  relogio: Relogio,
  ficha: Ficha,
}

export function Demo({ nome }: { nome: string }) {
  const Tela = DEMOS[nome]
  if (!Tela) throw new Error(`conteudo: não existe a demonstração "${nome}"`)
  const t = getT('demos')
  return (
    <figure className="demo">
      <figcaption>{t('aoVivo')}</figcaption>
      <LivePage>
        <Tela textos={t.texts} />
      </LivePage>
    </figure>
  )
}
