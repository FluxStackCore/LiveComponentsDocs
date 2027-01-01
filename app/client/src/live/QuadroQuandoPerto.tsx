'use client'
import { type ComponentProps, lazy } from 'react'
import type { Quadro } from './Quadro'
import { QuandoPerto } from './QuandoPerto'

const QuadroAoVivo = lazy(() => import('./QuadroAoVivo'))

export function QuadroQuandoPerto(props: ComponentProps<typeof Quadro>) {
  return (
    <QuandoPerto antes={<div className="quadro-vazio" />}>
      <QuadroAoVivo {...props} />
    </QuandoPerto>
  )
}
