// Os instrumentos do estúdio, feitos na hora com a Web Audio: nenhum arquivo de áudio.
import type { Som } from '@shared/estudio/musica'

/** Solta a nota no instante dado. */
export type Soltar = (quando: number) => void

const frequencia = (n: number) => 440 * 2 ** ((n - 69) / 12)

// ─── Peças de montar ─────────────────────────────────────────────────────────

const ruidos = new WeakMap<BaseAudioContext, AudioBuffer>()
function ruido(ctx: BaseAudioContext): AudioBuffer {
  let memoria = ruidos.get(ctx)
  if (!memoria) {
    memoria = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const canal = memoria.getChannelData(0)
    for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
    ruidos.set(ctx, memoria)
  }
  return memoria
}

interface Forma {
  pico: number
  ataque: number
  /** Em quanto tempo cai até `sustenta`. */
  queda: number
  /** 0 a 1: quanto fica enquanto a tecla está apertada. */
  sustenta: number
  solta: number
}

/** O volume no tempo. Dois ganhos em série, para soltar no meio do ataque sem estalo em nenhum navegador. */
function envelope(ctx: BaseAudioContext, saida: AudioNode, t: number, { pico, ataque, queda, sustenta, solta }: Forma) {
  const corpo = ctx.createGain()
  const fim = ctx.createGain()
  corpo.gain.setValueAtTime(0, t)
  corpo.gain.linearRampToValueAtTime(pico, t + ataque)
  corpo.gain.setTargetAtTime(pico * sustenta, t + ataque, queda / 3)
  corpo.connect(fim).connect(saida)
  const fontes: AudioScheduledSourceNode[] = []
  let solto = false
  return {
    entrada: corpo,
    ligar(fonte: AudioScheduledSourceNode) {
      fonte.start(t)
      fontes.push(fonte)
    },
    soltar(quando: number) {
      if (solto) return
      solto = true
      const s = Math.max(quando, t + ataque)
      fim.gain.setValueAtTime(1, s)
      fim.gain.setTargetAtTime(0, s, solta / 3)
      for (const fonte of fontes) fonte.stop(s + solta * 2.5)
    },
  }
}

function oscilador(ctx: BaseAudioContext, tipo: OscillatorType | PeriodicWave, hz: number, desafina = 0) {
  const fonte = ctx.createOscillator()
  if (tipo instanceof PeriodicWave) fonte.setPeriodicWave(tipo)
  else fonte.type = tipo
  fonte.frequency.value = hz
  fonte.detune.value = desafina
  return fonte
}

function filtro(ctx: BaseAudioContext, tipo: BiquadFilterType, hz: number, q = 0.7) {
  const no = ctx.createBiquadFilter()
  no.type = tipo
  no.frequency.value = Math.min(hz, ctx.sampleRate / 2.2)
  no.Q.value = q
  return no
}

function ganho(ctx: BaseAudioContext, valor: number) {
  const no = ctx.createGain()
  no.gain.value = valor
  return no
}

const ondas = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>()
/** Uma onda pela força de cada harmônico. */
function onda(ctx: BaseAudioContext, nome: string, harmonicos: number[]): PeriodicWave {
  const doContexto = ondas.get(ctx) ?? new Map<string, PeriodicWave>()
  ondas.set(ctx, doContexto)
  let pronta = doContexto.get(nome)
  if (!pronta) {
    const seno = new Float32Array([0, ...harmonicos])
    pronta = ctx.createPeriodicWave(new Float32Array(seno.length), seno)
    doContexto.set(nome, pronta)
  }
  return pronta
}

/** Um balanço lento na afinação, que entra depois do ataque. */
function vibrato(ctx: BaseAudioContext, alvo: AudioParam, t: number, hz: number, quanto: number, espera: number) {
  const lento = oscilador(ctx, 'sine', hz)
  const fundo = ctx.createGain()
  fundo.gain.setValueAtTime(0, t + espera)
  fundo.gain.linearRampToValueAtTime(quanto, t + espera + 0.4)
  lento.connect(fundo).connect(alvo)
  return lento
}

// ─── Instrumentos de notas ───────────────────────────────────────────────────

type Tocador = (ctx: BaseAudioContext, saida: AudioNode, n: number, forca: number, t: number) => Soltar

const piano: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  // Corda grave soa mais tempo; e quanto mais forte a tecla, mais brilho.
  const queda = Math.min(7, Math.max(0.7, 5.5 * 2 ** ((48 - n) / 20)))
  const voz = envelope(ctx, saida, t, { pico: 0.42 * forca, ataque: 0.003, queda, sustenta: 0, solta: 0.22 })
  const abre = filtro(ctx, 'lowpass', 400)
  abre.frequency.setValueAtTime(Math.min(16000, hz * (3 + forca * 9) + 600), t)
  abre.frequency.setTargetAtTime(hz * 2 + 350, t, queda / 5)
  abre.connect(voz.entrada)
  const forma = onda(ctx, 'piano', [1, 0.62, 0.34, 0.27, 0.16, 0.12, 0.05, 0.08, 0.04, 0.03, 0.02, 0.02])
  for (const desafina of [-3, 2.5]) {
    const corda = oscilador(ctx, forma, hz, desafina)
    corda.connect(abre)
    voz.ligar(corda)
  }
  // O martelo
  const batida = ctx.createBufferSource()
  batida.buffer = ruido(ctx)
  const toque = ctx.createGain()
  toque.gain.setValueAtTime(0.16 * forca, t)
  toque.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
  batida
    .connect(filtro(ctx, 'bandpass', Math.min(5200, hz * 5), 0.8))
    .connect(toque)
    .connect(saida)
  batida.start(t, Math.random())
  batida.stop(t + 0.05)
  return voz.soltar
}

const eletrico: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 0.4 * forca, ataque: 0.004, queda: 3.2, sustenta: 0.06, solta: 0.3 })
  const corpo = oscilador(ctx, 'sine', hz)
  // Dois moduladores de frequência: o calor, que segue a nota, e o sininho do começo.
  for (const [razao, indice, dura] of [
    [1, 1.1 * forca + 0.25, 1.4],
    [14, 0.55 * forca * forca, 0.09],
  ] as const) {
    const modulador = oscilador(ctx, 'sine', hz * razao)
    const fundo = ctx.createGain()
    fundo.gain.setValueAtTime(hz * indice, t)
    fundo.gain.setTargetAtTime(hz * indice * 0.12, t, dura)
    modulador.connect(fundo).connect(corpo.frequency)
    voz.ligar(modulador)
  }
  corpo.connect(voz.entrada)
  voz.ligar(corpo)
  return voz.soltar
}

const orgao: Tocador = (ctx, saida, n, forca, t) => {
  const voz = envelope(ctx, saida, t, {
    pico: 0.16 + 0.08 * forca,
    ataque: 0.008,
    queda: 0.1,
    sustenta: 1,
    solta: 0.07,
  })
  // Uma oitava abaixo, para os registros 16', 8', 5⅓', 4' e 2⅔' caírem em harmônicos inteiros.
  const tubos = oscilador(
    ctx,
    onda(ctx, 'orgao', [0.7, 1, 0.55, 0.6, 0, 0.35, 0, 0.25, 0, 0, 0, 0.14]),
    frequencia(n - 12),
  )
  tubos.connect(voz.entrada)
  voz.ligar(vibrato(ctx, tubos.detune, t, 6.2, 9, 0.15))
  voz.ligar(tubos)
  return voz.soltar
}

/** Corda dedilhada (Karplus-Strong): um sopro de ruído dando voltas num atraso do tamanho da nota. */
const cordas = new Map<string, Float32Array<ArrayBuffer>>()
function dedilhar(taxa: number, n: number): Float32Array<ArrayBuffer> {
  const chave = `${taxa}-${n}`
  const pronta = cordas.get(chave)
  if (pronta) return pronta
  const volta = Math.round(taxa / frequencia(n) - 0.5)
  const som = new Float32Array(Math.floor(taxa * 3))
  const perda = n > 72 ? 0.994 : 0.9975
  let antes = 0
  for (let i = 0; i < som.length; i++) {
    if (i <= volta) {
      antes = antes * 0.45 + (Math.random() * 2 - 1) * 0.55
      som[i] = antes
    } else som[i] = (perda * ((som[i - volta] ?? 0) + (som[i - volta - 1] ?? 0))) / 2
  }
  cordas.set(chave, som)
  return som
}
const violao: Tocador = (ctx, saida, n, forca, t) => {
  const som = dedilhar(ctx.sampleRate, n)
  const memoria = ctx.createBuffer(1, som.length, ctx.sampleRate)
  memoria.copyToChannel(som, 0)
  const voz = envelope(ctx, saida, t, { pico: 0.95 * forca, ataque: 0.001, queda: 1, sustenta: 1, solta: 0.12 })
  const corda = ctx.createBufferSource()
  corda.buffer = memoria
  // A volta tem um número inteiro de amostras (e meia, da média): a velocidade corrige o que falta para afinar.
  const volta = ctx.sampleRate / frequencia(n)
  corda.playbackRate.value = (Math.round(volta - 0.5) + 0.5) / volta
  const caixa = filtro(ctx, 'peaking', 190, 1.1)
  caixa.gain.value = 5
  corda
    .connect(filtro(ctx, 'lowpass', 1800 + forca * 5200))
    .connect(caixa)
    .connect(voz.entrada)
  voz.ligar(corda)
  return voz.soltar
}

const baixo: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 0.55 * forca, ataque: 0.005, queda: 1.6, sustenta: 0.35, solta: 0.09 })
  const dedo = filtro(ctx, 'lowpass', 300, 2.2)
  dedo.frequency.setValueAtTime(hz * 4 + 900 * forca, t)
  dedo.frequency.setTargetAtTime(hz * 2 + 120, t, 0.13)
  dedo.connect(voz.entrada)
  for (const [tipo, volume] of [
    ['triangle', 0.95],
    ['sawtooth', 0.35],
  ] as const) {
    const corda = oscilador(ctx, tipo, hz)
    corda.connect(ganho(ctx, volume)).connect(dedo)
    voz.ligar(corda)
  }
  return voz.soltar
}

const curvas = new Map<number, Float32Array<ArrayBuffer>>()
function saturar(ctx: BaseAudioContext, quanto: number) {
  let curva = curvas.get(quanto)
  if (!curva) {
    curva = new Float32Array(513)
    for (let i = 0; i < curva.length; i++) curva[i] = Math.tanh((i / 256 - 1) * quanto) / Math.tanh(quanto)
    curvas.set(quanto, curva)
  }
  const no = ctx.createWaveShaper()
  no.curve = curva
  return no
}
const grave: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 0.75 * forca, ataque: 0.004, queda: 2.2, sustenta: 0.3, solta: 0.12 })
  const corpo = oscilador(ctx, 'sine', hz)
  corpo.frequency.setValueAtTime(hz * 2.6, t)
  corpo.frequency.exponentialRampToValueAtTime(hz, t + 0.055)
  corpo.connect(saturar(ctx, 2.4)).connect(voz.entrada)
  voz.ligar(corpo)
  return voz.soltar
}

const naipe: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, {
    pico: 0.13 * forca + 0.03,
    ataque: 0.16,
    queda: 0.8,
    sustenta: 0.85,
    solta: 0.7,
  })
  const arco = filtro(ctx, 'lowpass', 500, 0.4)
  arco.frequency.setValueAtTime(600 + hz, t)
  arco.frequency.linearRampToValueAtTime(1600 + hz * 2 + forca * 1400, t + 0.45)
  arco.connect(voz.entrada)
  for (const desafina of [-11, -4, 5, 12]) {
    const corda = oscilador(ctx, 'sawtooth', hz, desafina)
    voz.ligar(vibrato(ctx, corda.detune, t, 4.6 + desafina / 20, 5, 0.3))
    corda.connect(arco)
    voz.ligar(corda)
  }
  return voz.soltar
}

const solo: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, {
    pico: 0.2 * forca + 0.03,
    ataque: 0.006,
    queda: 0.5,
    sustenta: 0.6,
    solta: 0.16,
  })
  const corte = filtro(ctx, 'lowpass', 1200, 5)
  corte.frequency.setValueAtTime(Math.min(15000, hz * 7 + 2400 * forca), t)
  corte.frequency.setTargetAtTime(hz * 2.4 + 500, t, 0.16)
  corte.connect(voz.entrada)
  for (const [tipo, oitava, desafina] of [
    ['sawtooth', 1, -7],
    ['sawtooth', 1, 7],
    ['square', 0.5, 0],
  ] as const) {
    const fonte = oscilador(ctx, tipo, hz * oitava, desafina)
    if (oitava === 1) voz.ligar(vibrato(ctx, fonte.detune, t, 5.4, 10, 0.35))
    fonte.connect(ganho(ctx, oitava === 1 ? 0.5 : 0.28)).connect(corte)
    voz.ligar(fonte)
  }
  return voz.soltar
}

const vibrafone: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 1, ataque: 0.001, queda: 1, sustenta: 1, solta: 0.9 })
  for (const [razao, volume, dura] of [
    [1, 0.38, 1.9],
    [3.98, 0.12 * forca, 0.5],
    [10.1, 0.07 * forca, 0.09],
  ] as const) {
    if (hz * razao > 15000) continue
    const lamina = oscilador(ctx, 'sine', hz * razao)
    const toque = ctx.createGain()
    toque.gain.setValueAtTime(0, t)
    toque.gain.linearRampToValueAtTime(volume * forca, t + 0.002)
    toque.gain.setTargetAtTime(0, t + 0.002, dura / 2)
    lamina.connect(toque).connect(voz.entrada)
    voz.ligar(lamina)
  }
  return voz.soltar
}

const flauta: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, {
    pico: 0.3 * forca + 0.04,
    ataque: 0.045,
    queda: 0.3,
    sustenta: 0.85,
    solta: 0.13,
  })
  const tubo = oscilador(ctx, onda(ctx, 'flauta', [1, 0.24, 0.13, 0.04, 0.02]), hz)
  tubo.detune.setValueAtTime(-25, t)
  tubo.detune.linearRampToValueAtTime(0, t + 0.07)
  voz.ligar(vibrato(ctx, tubo.detune, t, 5.1, 13, 0.25))
  tubo.connect(voz.entrada)
  voz.ligar(tubo)
  const sopro = ctx.createBufferSource()
  sopro.buffer = ruido(ctx)
  sopro.loop = true
  sopro
    .connect(filtro(ctx, 'bandpass', hz * 2, 2.5))
    .connect(ganho(ctx, 0.1))
    .connect(voz.entrada)
  voz.ligar(sopro)
  return voz.soltar
}

// ─── Peças de percussão ──────────────────────────────────────────────────────

/** Um tom que cai: bumbo, tons, surdo, conga. */
function pele(
  ctx: BaseAudioContext,
  saida: AudioNode,
  t: number,
  de: number,
  ate: number,
  cai: number,
  dura: number,
  volume: number,
  tipo: OscillatorType = 'sine',
) {
  const fonte = oscilador(ctx, tipo, de)
  const toque = ctx.createGain()
  fonte.frequency.setValueAtTime(de, t)
  fonte.frequency.exponentialRampToValueAtTime(ate, t + cai)
  toque.gain.setValueAtTime(volume, t)
  toque.gain.exponentialRampToValueAtTime(0.0008, t + dura)
  fonte.connect(toque).connect(saida)
  fonte.start(t)
  fonte.stop(t + dura)
}

/** Um sopro de ruído filtrado: caixa, chimbal, pandeiro, ganzá. */
function chiado(
  ctx: BaseAudioContext,
  saida: AudioNode,
  t: number,
  tipo: BiquadFilterType,
  hz: number,
  q: number,
  dura: number,
  volume: number,
  ataque = 0.001,
) {
  const fonte = ctx.createBufferSource()
  fonte.buffer = ruido(ctx)
  const toque = ctx.createGain()
  toque.gain.setValueAtTime(0.0001, t)
  toque.gain.linearRampToValueAtTime(volume, t + ataque)
  toque.gain.exponentialRampToValueAtTime(0.0005, t + ataque + dura)
  fonte
    .connect(filtro(ctx, tipo, hz, q))
    .connect(toque)
    .connect(saida)
  fonte.start(t, Math.random())
  fonte.stop(t + ataque + dura + 0.02)
  return toque
}

/** Metal: seis ondas quadradas que não combinam entre si, só com o agudo. */
function metal(
  ctx: BaseAudioContext,
  saida: AudioNode,
  t: number,
  base: number,
  corte: number,
  dura: number,
  volume: number,
) {
  const agudo = filtro(ctx, 'highpass', corte, 0.6)
  const toque = ctx.createGain()
  toque.gain.setValueAtTime(volume, t)
  toque.gain.exponentialRampToValueAtTime(0.0005, t + dura)
  agudo.connect(toque).connect(saida)
  for (const razao of [2, 3, 4.16, 5.43, 6.79, 8.21]) {
    const fonte = oscilador(ctx, 'square', base * razao)
    fonte.connect(agudo)
    fonte.start(t)
    fonte.stop(t + dura)
  }
  return toque
}

function sino(ctx: BaseAudioContext, saida: AudioNode, t: number, hz: number, dura: number, volume: number) {
  for (const [razao, parte] of [
    [1, 1],
    [2.72, 0.45],
    [5.2, 0.16],
  ] as const) {
    pele(
      ctx,
      saida,
      t,
      hz * razao,
      hz * razao * 0.997,
      dura,
      dura / razao ** 0.4,
      volume * parte,
      razao === 1 ? 'triangle' : 'sine',
    )
  }
}

type Batida = (ctx: BaseAudioContext, saida: AudioNode, v: number, t: number) => unknown

const BATIDAS: Record<number, Batida> = {
  // Bateria
  36(ctx, saida, v, t) {
    pele(ctx, saida, t, 165, 47, 0.09, 0.42, 1 * v)
    chiado(ctx, saida, t, 'lowpass', 2400, 0.7, 0.014, 0.3 * v)
  },
  38(ctx, saida, v, t) {
    pele(ctx, saida, t, 260, 175, 0.05, 0.13, 0.5 * v, 'triangle')
    chiado(ctx, saida, t, 'highpass', 1500, 0.7, 0.17, 0.5 * v)
  },
  39(ctx, saida, v, t) {
    for (const atraso of [0, 0.011, 0.023])
      chiado(ctx, saida, t + atraso, 'bandpass', 1350, 1.3, atraso === 0.023 ? 0.15 : 0.012, 0.75 * v)
  },
  42: (ctx, saida, v, t) => metal(ctx, saida, t, 90, 7600, 0.05, 0.15 * v).gain,
  46: (ctx, saida, v, t) => metal(ctx, saida, t, 90, 7000, 0.36, 0.13 * v).gain,
  49(ctx, saida, v, t) {
    metal(ctx, saida, t, 116, 4200, 1.5, 0.075 * v)
    chiado(ctx, saida, t, 'highpass', 5200, 0.5, 1.3, 0.2 * v)
  },
  51(ctx, saida, v, t) {
    metal(ctx, saida, t, 142, 6200, 0.75, 0.05 * v)
    sino(ctx, saida, t, 2850, 0.28, 0.06 * v)
  },
  50: (ctx, saida, v, t) => pele(ctx, saida, t, 290, 185, 0.12, 0.3, 0.7 * v),
  45: (ctx, saida, v, t) => pele(ctx, saida, t, 210, 125, 0.13, 0.36, 0.75 * v),
  41: (ctx, saida, v, t) => pele(ctx, saida, t, 150, 82, 0.14, 0.45, 0.85 * v),
  // Percussão brasileira
  87(ctx, saida, v, t) {
    pele(ctx, saida, t, 98, 66, 0.1, 0.75, 1 * v)
    chiado(ctx, saida, t, 'lowpass', 900, 0.7, 0.02, 0.3 * v)
  },
  86(ctx, saida, v, t) {
    pele(ctx, saida, t, 112, 84, 0.05, 0.16, 0.75 * v)
    chiado(ctx, saida, t, 'lowpass', 1200, 0.7, 0.03, 0.35 * v)
  },
  54(ctx, saida, v, t) {
    metal(ctx, saida, t, 148, 6600, 0.11, 0.08 * v)
    chiado(ctx, saida, t, 'bandpass', 8200, 1.4, 0.07, 0.24 * v)
    if (v > 0.65) pele(ctx, saida, t, 210, 150, 0.05, 0.12, 0.4 * v)
  },
  65(ctx, saida, v, t) {
    pele(ctx, saida, t, 860, 610, 0.03, 0.08, 0.5 * v, 'triangle')
    chiado(ctx, saida, t, 'bandpass', 3200, 1.2, 0.025, 0.4 * v)
  },
  67: (ctx, saida, v, t) => sino(ctx, saida, t, 1190, 0.26, 0.24 * v),
  68: (ctx, saida, v, t) => sino(ctx, saida, t, 830, 0.32, 0.26 * v),
  70: (ctx, saida, v, t) => chiado(ctx, saida, t, 'bandpass', 6400, 1.1, 0.055, 0.42 * v, 0.014),
  73(ctx, saida, v, t) {
    for (let dente = 0; dente < 7; dente++)
      chiado(ctx, saida, t + dente * 0.017, 'bandpass', 2500 + dente * 190, 3, 0.011, 0.55 * v)
  },
  75: (ctx, saida, v, t) => pele(ctx, saida, t, 2450, 2400, 0.03, 0.06, 0.5 * v),
  63(ctx, saida, v, t) {
    pele(ctx, saida, t, 330, 232, 0.05, 0.26, 0.7 * v)
    chiado(ctx, saida, t, 'bandpass', 1500, 0.9, 0.012, 0.35 * v)
  },
  78(ctx, saida, v, t) {
    const gemido = oscilador(ctx, 'sawtooth', 380)
    const toque = ctx.createGain()
    gemido.frequency.setValueAtTime(390, t)
    gemido.frequency.linearRampToValueAtTime(640, t + 0.09)
    gemido.frequency.linearRampToValueAtTime(450, t + 0.2)
    toque.gain.setValueAtTime(0.0001, t)
    toque.gain.linearRampToValueAtTime(0.26 * v, t + 0.03)
    toque.gain.exponentialRampToValueAtTime(0.0005, t + 0.22)
    gemido
      .connect(filtro(ctx, 'bandpass', 1050, 2.2))
      .connect(toque)
      .connect(saida)
    gemido.start(t)
    gemido.stop(t + 0.23)
  },
}

// ─── Tocar ───────────────────────────────────────────────────────────────────

const MELODICOS: Partial<Record<Som, Tocador>> = {
  ...{ piano, eletrico, orgao, violao, baixo, grave, cordas: naipe, solo, vibrafone, flauta },
}
/** O chimbal fechado cala o aberto. */
const abertos = new WeakMap<AudioNode, AudioParam>()

/** Toca uma nota e devolve como soltá-la. Serve para o som ao vivo e para gravar o .wav. */
export function tocarNota(ctx: BaseAudioContext, saida: AudioNode, som: Som, n: number, v: number, t: number): Soltar {
  const forca = (v / 127) ** 1.25
  const melodico = MELODICOS[som]
  if (melodico) return melodico(ctx, saida, n, forca, t)
  if (n === 42) abertos.get(saida)?.setTargetAtTime(0, t, 0.008)
  const volume = BATIDAS[n]?.(ctx, saida, forca, t)
  if (n === 46 && volume instanceof AudioParam) abertos.set(saida, volume)
  return () => {}
}

/** O clique do metrônomo. */
export function clique(ctx: BaseAudioContext, saida: AudioNode, t: number, forte: boolean) {
  pele(ctx, saida, t, forte ? 1900 : 1300, forte ? 1850 : 1260, 0.03, 0.045, 0.28)
}
