// Os instrumentos gravados de verdade. Cada um é um .mp3 só, com as notas em fila, e só baixa quando uma faixa o usa.
// Quem os monta é scripts/gravados.ts. De onde vêm e com que licença: public/sons/LICENCAS.txt.
import { ehKit, type Som } from '@shared/estudio/musica'
import { aoAcabar, filtro, type Soltar } from './pecasDeSom'
import mapa from './sons/mapa.json'

interface DoMapa {
  volume: number
  /** Em quanto tempo cala depois de solta. */
  solta: number
  /** Gravado com uma força só: o filtro faz as outras. */
  brilho: boolean
  /** Nota, camada, altura medida, começo no arquivo e tamanho. Nas que se emendam, também a volta e o tempo em que somem. */
  notas: number[][]
}
const MAPA: Partial<Record<Som, DoMapa>> = mapa
export const temGravacao = (som: Som) => som in MAPA

export interface Trecho {
  n: number
  camada: number
  altura: number
  inicio: number
  tamanho: number
  volta: number
  some: number
}

interface Instrumento extends Omit<DoMapa, 'notas'> {
  memoria: AudioBuffer
  trechos: Trecho[]
  maior: number
  /** Quantas vezes cada nota já tocou. */
  vezes: Map<number, number>
}
const prontos = new Map<Som, Instrumento>()
const chegando = new Map<Som, Promise<void>>()

/** O pulso do começo do arquivo, em segundos. Cada navegador põe um silêncio diferente antes de um MP3. */
const PULSO_S = 0.05

function atrasoDe(memoria: AudioBuffer): number {
  const canal = memoria.getChannelData(0)
  let pico = 0
  for (let i = 0; i < memoria.sampleRate * 0.14; i++) if (Math.abs(canal[i] ?? 0) > Math.abs(canal[pico] ?? 0)) pico = i
  return pico / memoria.sampleRate - PULSO_S
}

/** O MP3 muda um pouco as duas pontas da emenda. Põe as duas em amostras inteiras e faz uma chegar na outra, sem degrau. */
function acertarEmenda(memoria: AudioBuffer, trecho: Trecho) {
  const { sampleRate: taxa } = memoria
  const canal = memoria.getChannelData(0)
  const volta = Math.round((trecho.inicio + trecho.volta) * taxa)
  const fim = volta + Math.round((trecho.tamanho - trecho.volta) * taxa)
  const mistura = Math.round(taxa * 0.012)
  for (let i = 0; i <= mistura; i++) {
    const parte = i / mistura
    canal[fim - i] = (canal[fim - i] ?? 0) * parte + (canal[volta - i] ?? 0) * (1 - parte)
  }
  trecho.volta = volta / taxa - trecho.inicio
  trecho.tamanho = fim / taxa - trecho.inicio
}

async function baixar(ctx: BaseAudioContext, som: Som, { notas, ...resto }: DoMapa) {
  const resposta = await fetch(new URL(`./sons/${som}.mp3`, import.meta.url))
  if (!resposta.ok) throw new Error(`${som}: ${resposta.status}`)
  const memoria = await ctx.decodeAudioData(await resposta.arrayBuffer())
  const atraso = atrasoDe(memoria)
  const trechos = notas.map(
    ([n = 0, camada = 0, altura = 0, inicio = 0, tamanho = 0, volta = 0, some = 0]): Trecho => ({
      ...{ n, camada, altura, inicio: inicio + atraso, tamanho, volta, some },
    }),
  )
  for (const trecho of trechos) if (trecho.volta > 0) acertarEmenda(memoria, trecho)
  const maior = Math.max(...trechos.map(({ camada }) => camada))
  prontos.set(som, { ...resto, memoria, trechos, maior, vezes: new Map() })
}

/** Baixa e abre os sons pedidos, uma vez só cada um. Rejeita se a rede falhar: dá para pedir de novo. */
export async function carregar(ctx: BaseAudioContext, sons: readonly Som[]): Promise<void> {
  await Promise.all(
    sons.map((som) => {
      const doMapa = MAPA[som]
      if (!doMapa || prontos.has(som)) return undefined
      let vindo = chegando.get(som)
      if (!vindo) {
        vindo = baixar(ctx, som, doMapa).finally(() => chegando.delete(som))
        chegando.set(som, vindo)
      }
      return vindo
    }),
  )
}

/** A gravação mais perto da nota, na camada da força. Com várias iguais, uma de cada vez: o prato repetido não soa de máquina. */
export function escolher(trechos: readonly Trecho[], n: number, forca: number, maior: number, vez: number) {
  const camada = Math.min(maior, Math.floor(forca ** 0.8 * (maior + 1)))
  let perto = Number.POSITIVE_INFINITY
  let iguais: Trecho[] = []
  for (const trecho of trechos) {
    // Trocar de camada é melhor que esticar demais.
    const longe = Math.abs(trecho.n - n) + Math.abs(trecho.camada - camada) * 5
    if (longe < perto) [perto, iguais] = [longe, [trecho]]
    else if (longe === perto && trecho.n === iguais[0]?.n && trecho.camada === iguais[0].camada) iguais.push(trecho)
  }
  return iguais[vez % iguais.length]
}

const CHIMBAL = { fechado: 42, aberto: 46 }
/** O chimbal fechado cala o aberto da mesma faixa. */
const abertos = new WeakMap<AudioNode, AudioParam>()

/** Toca a nota gravada, ou `null` enquanto ela não chegou (ou se o som é feito pelo navegador). */
export function tocarGravado(
  ctx: BaseAudioContext,
  saida: AudioNode,
  som: Som,
  n: number,
  forca: number,
  t: number,
): Soltar | null {
  const instrumento = prontos.get(som)
  if (!instrumento) return null
  const { memoria, trechos, maior, volume, solta, brilho } = instrumento
  const vez = instrumento.vezes.get(n) ?? 0
  instrumento.vezes.set(n, vez + 1)
  const kit = ehKit(som)
  const trecho = escolher(trechos, n, forca, maior, vez)
  if (!trecho || (kit && trecho.n !== n)) return null

  const fonte = ctx.createBufferSource()
  fonte.buffer = memoria
  const passo = 2 ** ((n - trecho.altura) / 12)
  fonte.playbackRate.value = passo
  const nivel = ctx.createGain()
  const pico = volume * forca
  nivel.gain.setValueAtTime(0, t)
  nivel.gain.linearRampToValueAtTime(pico, t + 0.002)
  const fim = ctx.createGain()
  if (brilho && forca < 0.9) fonte.connect(filtro(ctx, 'lowpass', 900 * 2 ** (forca * 4.6), 0.5)).connect(nivel)
  else fonte.connect(nivel)
  nivel.connect(fim).connect(saida)
  aoAcabar(fonte, fim)

  // Quando a nota acaba sozinha.
  let acaba = t + trecho.tamanho / passo
  if (trecho.volta > 0) {
    fonte.loop = true
    fonte.loopStart = trecho.inicio + trecho.volta
    fonte.loopEnd = trecho.inicio + trecho.tamanho
    acaba = Number.POSITIVE_INFINITY
    if (trecho.some > 0) {
      const desde = t + trecho.volta / passo
      nivel.gain.setValueAtTime(pico, desde)
      nivel.gain.setTargetAtTime(0, desde, trecho.some / passo)
      acaba = desde + (trecho.some / passo) * 7
    }
  }
  fonte.start(t, trecho.inicio)
  if (acaba < Number.POSITIVE_INFINITY) fonte.stop(acaba)

  if (kit) {
    if (n === CHIMBAL.fechado) abertos.get(saida)?.setTargetAtTime(0, t, 0.012)
    if (n === CHIMBAL.aberto) abertos.set(saida, fim.gain)
    return () => acaba
  }
  let silencio = 0
  return (quando) => {
    if (silencio > 0) return silencio
    const s = Math.max(quando, t + 0.03)
    silencio = Math.min(acaba, s + solta * 2.5)
    if (s >= acaba) return silencio
    fim.gain.setValueAtTime(1, s)
    fim.gain.setTargetAtTime(0, s, solta / 3)
    fonte.stop(silencio)
    return silencio
  }
}
