// A mesa de mixagem: um canal por faixa, com filtro, lado, volume e os envios para a sala (reverberação) e o eco.
import {
  atraso,
  COMPASSO,
  ehKit,
  type Faixa,
  msPorTique,
  type Musica,
  partitura,
  type Som,
  type Tocada,
} from '@shared/estudio/musica'
import { carregar } from './gravados'
import { tocarNota } from './instrumentos'
import type { Soltar } from './pecasDeSom'

interface Canal {
  entrada: GainNode
  brilho: BiquadFilterNode
  lado: StereoPannerNode
  volume: GainNode
  sala: GainNode
  eco: GainNode
  medidor: AnalyserNode | null
}

/** Uma nota que soa ao vivo. `no` é por onde ela se corta. */
interface Voz {
  no: GainNode
  v: number
  t: number
  /** Quando ela se cala. Infinito: ainda não foi solta. */
  acaba: number
}
/** Quantas notas soam ao mesmo tempo ao vivo, fora as batidas, que são curtas. Uma música comum não passa de 20. */
const VOZES = 96

const respostas = new Map<number, AudioBuffer>()
/** A resposta de uma sala: ruído que some, com o agudo sumindo antes. A mesma sempre: os pedaços do .wav se emendam. */
function resposta(ctx: BaseAudioContext): AudioBuffer {
  const pronta = respostas.get(ctx.sampleRate)
  if (pronta) return pronta
  const tamanho = Math.floor(ctx.sampleRate * 2.4)
  const memoria = ctx.createBuffer(2, tamanho, ctx.sampleRate)
  for (const lado of [0, 1]) {
    const canal = memoria.getChannelData(lado)
    let antes = 0
    for (let i = 0; i < tamanho; i++) {
      const passou = i / tamanho
      const abafa = 0.25 + passou * 0.6
      antes = antes * abafa + (Math.random() * 2 - 1) * (1 - abafa)
      canal[i] = antes * (1 - passou) ** 3.2 * Math.min(1, i / (ctx.sampleRate * 0.008))
    }
  }
  respostas.set(ctx.sampleRate, memoria)
  return memoria
}

/** O eco de uma colcheia pontuada, em segundos. */
const tempoDoEco = (bpm: number) => Math.min(1.9, (60 / bpm) * 0.75)

export class Mesa {
  readonly ctx: BaseAudioContext
  readonly saida: GainNode
  readonly geral: AnalyserNode
  private readonly canais = new Map<string, Canal>()
  private readonly sala: ConvolverNode
  private readonly eco: DelayNode
  private readonly aoVivo: boolean
  private vozes: Voz[] = []

  constructor(ctx: BaseAudioContext, { aoVivo }: { aoVivo: boolean }) {
    this.ctx = ctx
    this.aoVivo = aoVivo
    this.saida = ctx.createGain()
    this.saida.gain.value = 0.9
    const cola = ctx.createDynamicsCompressor()
    cola.threshold.value = -14
    cola.knee.value = 12
    cola.ratio.value = 3.5
    cola.attack.value = 0.006
    cola.release.value = 0.18
    this.geral = ctx.createAnalyser()
    this.geral.fftSize = 2048
    this.geral.smoothingTimeConstant = 0.78
    this.saida.connect(cola).connect(this.geral).connect(ctx.destination)

    this.sala = ctx.createConvolver()
    this.sala.buffer = resposta(ctx)
    this.sala.connect(this.saida)

    this.eco = ctx.createDelay(2)
    const volta = ctx.createGain()
    volta.gain.value = 0.42
    const abafa = ctx.createBiquadFilter()
    abafa.type = 'lowpass'
    abafa.frequency.value = 3200
    this.eco.connect(abafa).connect(volta).connect(this.eco)
    abafa.connect(this.saida)
  }

  private canal(id: string): Canal {
    const pronto = this.canais.get(id)
    if (pronto) return pronto
    const { ctx } = this
    const canal: Canal = {
      entrada: ctx.createGain(),
      brilho: ctx.createBiquadFilter(),
      lado: ctx.createStereoPanner(),
      volume: ctx.createGain(),
      sala: ctx.createGain(),
      eco: ctx.createGain(),
      medidor: this.aoVivo ? ctx.createAnalyser() : null,
    }
    canal.brilho.type = 'lowpass'
    canal.brilho.frequency.automationRate = 'k-rate'
    canal.entrada.connect(canal.brilho).connect(canal.lado).connect(canal.volume).connect(this.saida)
    canal.volume.connect(canal.sala).connect(this.sala)
    canal.volume.connect(canal.eco).connect(this.eco)
    if (canal.medidor) {
      canal.medidor.fftSize = 256
      canal.volume.connect(canal.medidor)
    }
    this.canais.set(id, canal)
    return canal
  }

  /** Põe os botões no lugar. Com alguma faixa em solo, só as de solo soam. */
  ajustar(faixas: readonly Faixa[], bpm: number, solos: ReadonlySet<string> = new Set()) {
    const agora = this.ctx.currentTime
    const ir = (botao: AudioParam, valor: number) =>
      this.aoVivo ? botao.setTargetAtTime(valor, agora, 0.015) : botao.setValueAtTime(valor, 0)
    const emSolo = faixas.some(({ id }) => solos.has(id))
    for (const faixa of faixas) {
      const canal = this.canal(faixa.id)
      const calada = faixa.mudo || (emSolo && !solos.has(faixa.id))
      ir(canal.volume.gain, calada ? 0 : faixa.volume ** 1.6)
      ir(canal.lado.pan, faixa.lado)
      ir(canal.brilho.frequency, 220 * 2 ** (faixa.brilho * 6.3))
      ir(canal.sala.gain, faixa.sala * 0.9)
      ir(canal.eco.gain, faixa.eco * 0.8)
    }
    ir(this.eco.delayTime, tempoDoEco(bpm))
    for (const [id, canal] of this.canais) {
      if (faixas.some((faixa) => faixa.id === id)) continue
      canal.volume.disconnect()
      this.canais.delete(id)
    }
  }

  tocar(faixa: Faixa, n: number, v: number, t: number): Soltar {
    const { ctx } = this
    const { entrada } = this.canal(faixa.id)
    if (!this.aoVivo || ehKit(faixa.som)) return tocarNota(ctx, entrada, faixa.som, n, v, t)
    this.abrirVaga()
    const voz: Voz = { no: ctx.createGain(), v, t, acaba: Number.POSITIVE_INFINITY }
    voz.no.connect(entrada)
    this.vozes.push(voz)
    const soltar = tocarNota(ctx, voz.no, faixa.som, n, v, t)
    return (quando) => {
      voz.acaba = soltar(quando) ?? quando + 1
      return voz.acaba
    }
  }

  /** Notas demais ao mesmo tempo fazem todas falharem. Antes disso sai a que menos falta faz: já solta, antiga, fraca. */
  private abrirVaga() {
    const agora = this.ctx.currentTime
    this.vozes = this.vozes.filter(({ acaba }) => acaba > agora)
    if (this.vozes.length < VOZES) return
    const falta = ({ v, t, acaba }: Voz) =>
      (v / (1 + Math.max(0, agora - t))) * (acaba === Number.POSITIVE_INFINITY ? 1 : 0.25)
    const sai = this.vozes.reduce((a, b) => (falta(b) < falta(a) ? b : a))
    this.vozes = this.vozes.filter((voz) => voz !== sai)
    sai.no.gain.setTargetAtTime(0, agora, 0.01)
    setTimeout(() => sai.no.disconnect(), 80)
  }

  /** O volume da faixa agora, de 0 a 1, para o medidor. */
  nivel(id: string): number {
    const medidor = this.canais.get(id)?.medidor
    if (!medidor) return 0
    const onda = new Float32Array(medidor.fftSize)
    medidor.getFloatTimeDomainData(onda)
    let pico = 0
    for (const ponto of onda) pico = Math.max(pico, Math.abs(ponto))
    return Math.min(1, pico ** 0.6)
  }
}

/** Baixa e abre a gravação de um instrumento, uma vez só. Não espera um clique, como o som ao vivo espera. */
export const abrirSom = (som: Som): Promise<void> => carregar(new OfflineAudioContext(1, 1, TAXA), [som])

// ─── A música inteira num arquivo .wav ───────────────────────────────────────

const TAXA = 44_100
const PARTE_S = 1
/** Silêncio no começo, para a primeira nota não nascer cortada. */
const FOLGA_S = 0.02
/** O que ainda soa depois do último compasso. */
const CAUDA_S = 2.5
const PEDACO_S = 30
const EMENDA_S = 0.05
/** O navegador calcula o som em blocos deste tamanho. Começando neles, a nota nasce igual em qualquer pedaço. */
const BLOCO = 128

interface Soando extends Omit<Tocada, 'i' | 'd'> {
  /** Em segundos. */
  t: number
  acaba: number
}
export interface Pedaco {
  /** O que ele põe no arquivo, em amostras. Passa por cima do começo do seguinte, e os dois se misturam na emenda. */
  de: number
  ate: number
  /** De onde se começa a tocar, para a sala, o eco e as notas compridas já estarem soando em `de`. */
  parte: number
  notas: Soando[]
}

/**
 * Divide a música em pedaços que se gravam sozinhos. De uma vez só, a música mais comprida pediria centenas de megabytes,
 * e um processador só faria tudo.
 */
export function pedacos(musica: Musica): Pedaco[] {
  const porTique = msPorTique(musica.bpm) / 1000
  const mudas = new Set(musica.faixas.flatMap(({ id, mudo }) => (mudo ? [id] : [])))
  const notas = partitura(musica)
    .todas()
    .filter(({ f }) => !mudas.has(f))
    .map(({ f, nota, i, d, n, v }): Soando => {
      const t = (i + atraso(i, musica.suingue)) * porTique + FOLGA_S
      return { f, nota, n, v, t, acaba: t + d * porTique }
    })
  const total = Math.ceil((musica.compassos * COMPASSO * porTique + CAUDA_S) * TAXA)
  const antes = CAUDA_S + 8 * tempoDoEco(musica.bpm)
  // O último nunca é menor que a emenda.
  const quantos = Math.max(1, Math.ceil((total / TAXA - EMENDA_S) / PEDACO_S))
  return Array.from({ length: quantos }, (_, k) => {
    const de = k * PEDACO_S * TAXA
    const ate = Math.min(total, Math.round(de + (PEDACO_S + EMENDA_S) * TAXA))
    const desde = de / TAXA - antes
    const dele = notas.filter(({ t, acaba }) => t < ate / TAXA && acaba > desde)
    const comeco = dele.reduce((menor, { t }) => Math.min(menor, t - FOLGA_S), desde)
    return { de, ate, parte: Math.max(0, Math.floor((comeco * TAXA) / BLOCO) * BLOCO), notas: dele }
  })
}

async function gravarPedaco({ bpm, faixas }: Musica, { ate, parte, notas }: Pedaco): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, ate - parte, TAXA)
  const mesa = new Mesa(ctx, { aoVivo: false })
  mesa.ajustar(faixas, bpm)
  const porId = new Map(faixas.map((faixa) => [faixa.id, faixa]))
  const inicio = parte / TAXA
  const partes = Map.groupBy(notas, ({ t }) => Math.floor(Math.max(0, t - FOLGA_S - inicio) / PARTE_S))
  const por = (qual: number) => {
    for (const { f, n, v, t, acaba } of partes.get(qual) ?? []) {
      const faixa = porId.get(f)
      if (faixa) mesa.tocar(faixa, n, v, t - inicio)(acaba - inicio)
    }
  }
  // Uma nota custa desde que existe, mesmo antes de soar: cada parte entra perto da hora. O Firefox não sabe parar no
  // meio, e ali entram todas de uma vez.
  for (const qual of partes.keys()) {
    if (qual === 0 || !('suspend' in ctx)) por(qual)
    else {
      void ctx.suspend(qual * PARTE_S).then(() => {
        por(qual)
        return ctx.resume()
      })
    }
  }
  return ctx.startRendering()
}

export async function paraWav(musica: Musica): Promise<Uint8Array<ArrayBuffer>> {
  const todos = pedacos(musica)
  // Sem rede, o arquivo sai com os sons feitos na hora.
  await Promise.allSettled(musica.faixas.flatMap(({ som, mudo }) => (mudo ? [] : [abrirSom(som)])))
  const total = todos.at(-1)?.ate ?? 0
  const bytes = cabecalho(total)
  const arquivo = new Int16Array(bytes.buffer, CABECALHO)
  const emenda = EMENDA_S * TAXA
  const fila = todos.values()
  // Cada pedaço usa um processador. Metade deles fica livre, para a página e a música que toca.
  const juntos = Math.max(1, Math.min(4, Math.floor((navigator.hardwareConcurrency || 2) / 2)))
  await Promise.all(
    Array.from({ length: juntos }, async () => {
      for (const pedaco of fila) {
        const { de, ate, parte } = pedaco
        const som = await gravarPedaco(musica, pedaco)
        for (const lado of [0, 1]) {
          const canal = som.getChannelData(lado)
          for (let i = de; i < ate; i++) {
            const entra = de > 0 ? Math.min(1, (i - de) / emenda) : 1
            const sai = ate < total ? Math.min(1, (ate - i) / emenda) : 1
            const ponto = Math.max(-1, Math.min(1, canal[i - parte] ?? 0)) * 0x7fff
            arquivo[i * 2 + lado] = (arquivo[i * 2 + lado] ?? 0) + Math.round(ponto * entra * sai)
          }
        }
      }
    }),
  )
  return bytes
}

const CABECALHO = 44
/** O arquivo no tamanho certo, com o começo escrito e o som ainda em silêncio. */
function cabecalho(amostras: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(CABECALHO + amostras * 4)
  const dados = new DataView(bytes.buffer)
  const letras = (em: number, texto: string) => bytes.set(new TextEncoder().encode(texto), em)
  letras(0, 'RIFF')
  dados.setUint32(4, bytes.length - 8, true)
  letras(8, 'WAVEfmt ')
  dados.setUint32(16, 16, true)
  dados.setUint16(20, 1, true)
  dados.setUint16(22, 2, true)
  dados.setUint32(24, TAXA, true)
  dados.setUint32(28, TAXA * 4, true)
  dados.setUint16(32, 4, true)
  dados.setUint16(34, 16, true)
  letras(36, 'data')
  dados.setUint32(40, amostras * 4, true)
  return bytes
}
