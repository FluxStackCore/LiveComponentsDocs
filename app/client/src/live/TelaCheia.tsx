'use client'
// Uma tela só, do tamanho do aparelho: é o que o QR code abre.
import { useEffect, useState } from 'react'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'
import { CODIGO, novoCodigo } from './codigo'
import { Tela } from './Tela'

export function TelaCheia({ textos }: { textos: TextsOf<'quadro'> }) {
  const t = createT(textos)
  const [codigo, setCodigo] = useState('')
  useEffect(() => {
    const pedido = new URLSearchParams(window.location.search).get('q') ?? ''
    setCodigo(CODIGO.test(pedido) ? pedido : novoCodigo())
  }, [])
  return <Tela codigo={codigo} quem={t('voce')} cor={4} limpar={t('limpar')} />
}
