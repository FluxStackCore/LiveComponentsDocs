'use client'
// O som em quadradinhos, como a roda da página inicial: uma coluna por faixa de frequência.
import { useEffect, useRef } from 'react'
import type { SomDoEstudio } from './useSom'

const COLUNAS = 28
const LINHAS = 7
const QUADRADO = 6
const VAO = 2

export function Visor({ aoQuadro }: { aoQuadro: SomDoEstudio['aoQuadro'] }) {
  const tela = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const pincel = tela.current?.getContext('2d')
    if (!pincel) return
    const alturas = new Float32Array(COLUNAS)
    let cores: string[] = []
    let quando = 0
    let dados: Uint8Array<ArrayBuffer> | undefined
    return aoQuadro((_ponto, mesa) => {
      // O tema pode mudar com a página aberta.
      if (performance.now() - quando > 1000 && tela.current) {
        quando = performance.now()
        const estilo = getComputedStyle(tela.current)
        cores = ['--visor-0', '--visor-1', '--visor-2', '--visor-3'].map((nome) => estilo.getPropertyValue(nome))
        // light-dark() só vira cor quando é aplicado: pergunta a um elemento.
        cores = cores.map((cor) => {
          const sonda = document.createElement('i')
          sonda.style.color = cor
          tela.current?.parentElement?.append(sonda)
          const pronta = getComputedStyle(sonda).color
          sonda.remove()
          return pronta
        })
      }
      if (mesa) {
        dados ??= new Uint8Array(mesa.geral.frequencyBinCount)
        mesa.geral.getByteFrequencyData(dados)
      }
      pincel.clearRect(0, 0, COLUNAS * (QUADRADO + VAO), LINHAS * (QUADRADO + VAO))
      for (let coluna = 0; coluna < COLUNAS; coluna++) {
        // De 40 Hz a 14 kHz, em passos iguais ao ouvido.
        const casa = (parte: number) => Math.floor((40 * 350 ** parte * 2048) / (mesa?.ctx.sampleRate ?? 48_000))
        let pico = 0
        for (let i = casa(coluna / COLUNAS); i <= casa((coluna + 1) / COLUNAS); i++)
          pico = Math.max(pico, dados?.[i] ?? 0)
        const alvo = Math.max(0, (pico / 255 - 0.28) / 0.66)
        alturas[coluna] = Math.max(alvo, (alturas[coluna] ?? 0) * 0.86)
        const acesos = Math.round((alturas[coluna] ?? 0) * LINHAS)
        for (let linha = 0; linha < LINHAS; linha++) {
          const aceso = linha < acesos
          pincel.fillStyle = (aceso ? cores[linha < 4 ? 1 : linha < 6 ? 2 : 3] : cores[0]) ?? '#888'
          pincel.fillRect(coluna * (QUADRADO + VAO), (LINHAS - 1 - linha) * (QUADRADO + VAO), QUADRADO, QUADRADO)
        }
      }
    })
  }, [aoQuadro])
  return (
    <span className="est-visor">
      <canvas
        ref={tela}
        width={COLUNAS * (QUADRADO + VAO) - VAO}
        height={LINHAS * (QUADRADO + VAO) - VAO}
        aria-hidden="true"
      />
    </span>
  )
}
