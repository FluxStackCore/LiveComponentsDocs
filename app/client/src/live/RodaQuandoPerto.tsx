'use client'
import { lazy, type ComponentProps } from 'react'
import { QuandoPerto } from './QuandoPerto'
import type { Roda } from './Roda'

const RodaAoVivo = lazy(() => import('./RodaAoVivo'))

export function RodaQuandoPerto(props: ComponentProps<typeof Roda>) {
  return (
    <QuandoPerto antes={<div className="roda roda-vazia" />}>
      <RodaAoVivo {...props} />
    </QuandoPerto>
  )
}
