// A mesa de mixagem: um canal por faixa, com filtro, lado, volume e os envios para a sala (reverberação) e o eco.
import { atraso, COMPASSO, type Faixa, msPorTique, type Musica } from '@shared/estudio/musica'
import { type Soltar, tocarNota } from './instrumentos'

interface Canal {
  entrada: GainNode
  brilho: BiquadFilterNode
  lado: StereoPannerNode
  volume: GainNode
  sala: GainNode
  eco: GainNode
  medidor: AnalyserNode | null
}

/** A resposta de uma sala: ruído que some, com o agudo sumindo antes. */
function resposta(ctx: BaseAudioContext): AudioBuffer {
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
  return memoria
}

export class Mesa {
  readonly ctx: BaseAudioContext
  readonly saida: GainNode
  readonly geral: AnalyserNode
  private readonly canais = new Map<string, Canal>()
  private readonly sala: ConvolverNode
  private readonly eco: DelayNode
  private readonly aoVivo: boolean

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
    ir(this.eco.delayTime, Math.min(1.9, (60 / bpm) * 0.75))
    for (const [id, canal] of this.canais) {
      if (faixas.some((faixa) => faixa.id === id)) continue
      canal.volume.disconnect()
      this.canais.delete(id)
    }
  }

  tocar(faixa: Faixa, n: number, v: number, t: number): Soltar {
    return tocarNota(this.ctx, this.canal(faixa.id).entrada, faixa.som, n, v, t)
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

// ─── A música inteira num arquivo .wav ───────────────────────────────────────

const TAXA = 44_100
const PARTE_S = 1
/** Silêncio no começo, para a primeira nota não nascer cortada. */
const FOLGA_S = 0.02

export async function paraWav(musica: Musica): Promise<Uint8Array<ArrayBuffer>> {
  const porTique = msPorTique(musica.bpm) / 1000
  const segundos = musica.compassos * COMPASSO * porTique + 2.5
  const ctx = new OfflineAudioContext(2, Math.ceil(segundos * TAXA), TAXA)
  const mesa = new Mesa(ctx, { aoVivo: false })
  mesa.ajustar(musica.faixas, musica.bpm)
  const faixas = new Map(musica.faixas.map((faixa) => [faixa.id, faixa]))
  const partes = Map.groupBy(musica.notas, ({ i }) => Math.floor((i * porTique) / PARTE_S))
  const por = (parte: number) => {
    for (const { f, i, d, n, v } of partes.get(parte) ?? []) {
      const faixa = faixas.get(f)
      if (!faixa || faixa.mudo) continue
      const t = (i + atraso(i, musica.suingue)) * porTique + FOLGA_S
      mesa.tocar(faixa, n, v, t)(t + d * porTique)
    }
  }
  // Uma nota custa desde que existe, mesmo antes de soar: cada parte entra perto da hora. O Firefox não sabe parar no
  // meio, e ali entram todas de uma vez.
  for (const parte of partes.keys()) {
    if (parte === 0 || !('suspend' in ctx)) por(parte)
    else {
      void ctx.suspend(parte * PARTE_S).then(() => {
        por(parte)
        return ctx.resume()
      })
    }
  }
  return empacotar(await ctx.startRendering())
}

function empacotar(som: AudioBuffer): Uint8Array<ArrayBuffer> {
  const canais = [som.getChannelData(0), som.getChannelData(1)]
  const bytes = new Uint8Array(44 + som.length * 4)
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
  dados.setUint32(40, som.length * 4, true)
  for (let i = 0, em = 44; i < som.length; i++) {
    for (const canal of canais) {
      dados.setInt16(em, Math.max(-1, Math.min(1, canal[i] ?? 0)) * 0x7fff, true)
      em += 2
    }
  }
  return bytes
}
