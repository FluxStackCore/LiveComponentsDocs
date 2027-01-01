// As peças com que os instrumentos do estúdio são montados, na Web Audio. Aqui nada sabe de instrumento nenhum.

/** Solta a nota no instante dado, e diz quando ela acaba de soar. */
export type Soltar = (quando: number) => number | void

/** Toca uma nota: `forca` vai de 0 a 1. */
export type Tocador = (ctx: BaseAudioContext, saida: AudioNode, n: number, forca: number, t: number) => Soltar

/** Toca uma peça de um kit. Devolve o volume dela quando outra peça pode calá-la. */
export type Batida = (ctx: BaseAudioContext, saida: AudioNode, v: number, t: number) => unknown

export const frequencia = (n: number) => 440 * 2 ** ((n - 69) / 12)

// ─── Peças de montar ─────────────────────────────────────────────────────────

/** Dois segundos de ruído branco, os mesmos para todos. */
const ruidos = new WeakMap<BaseAudioContext, AudioBuffer>()
export function ruido(ctx: BaseAudioContext): AudioBuffer {
  let memoria = ruidos.get(ctx)
  if (!memoria) {
    memoria = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const canal = memoria.getChannelData(0)
    for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
    ruidos.set(ctx, memoria)
  }
  return memoria
}

export interface Forma {
  pico: number
  ataque: number
  /** Em quanto tempo cai até `sustenta`. */
  queda: number
  /** 0 a 1: quanto fica enquanto a tecla está apertada. */
  sustenta: number
  solta: number
}

/**
 * Tira da mesa o que já soou. `envelope` e as peças de percussão já o fazem. O navegador continua calculando os nós de uma nota que acabou, e numa música cheia eles
 * se somam até o som falhar.
 */
export function aoAcabar(fonte: AudioScheduledSourceNode, saida: AudioNode) {
  fonte.onended = () => saida.disconnect()
}

/** O volume no tempo. Dois ganhos em série, para soltar no meio do ataque sem estalo em nenhum navegador. */
export function envelope(
  ctx: BaseAudioContext,
  saida: AudioNode,
  t: number,
  { pico, ataque, queda, sustenta, solta }: Forma,
) {
  const corpo = ctx.createGain()
  const fim = ctx.createGain()
  corpo.gain.setValueAtTime(0, t)
  corpo.gain.linearRampToValueAtTime(pico, t + ataque)
  corpo.gain.setTargetAtTime(pico * sustenta, t + ataque, queda / 3)
  corpo.connect(fim).connect(saida)
  const fontes: AudioScheduledSourceNode[] = []
  let silencio = 0
  return {
    entrada: corpo,
    ligar(fonte: AudioScheduledSourceNode) {
      fonte.start(t)
      fontes.push(fonte)
    },
    soltar(quando: number) {
      if (silencio > 0) return silencio
      const s = Math.max(quando, t + ataque)
      silencio = s + solta * 2.5
      fim.gain.setValueAtTime(1, s)
      fim.gain.setTargetAtTime(0, s, solta / 3)
      for (const fonte of fontes) fonte.stop(silencio)
      if (fontes[0]) aoAcabar(fontes[0], fim)
      return silencio
    },
  }
}

export function oscilador(ctx: BaseAudioContext, tipo: OscillatorType | PeriodicWave, hz: number, desafina = 0) {
  const fonte = ctx.createOscillator()
  if (tipo instanceof PeriodicWave) fonte.setPeriodicWave(tipo)
  else fonte.type = tipo
  fonte.frequency.value = hz
  // O vibrato anda devagar: uma conta a cada 128 amostras basta, e custa a metade.
  fonte.detune.automationRate = 'k-rate'
  fonte.detune.value = desafina
  return fonte
}

/** Para mover o corte, crie o filtro já no valor de partida: é o que ele usa até o bloco seguinte ao início da nota. */
export function filtro(ctx: BaseAudioContext, tipo: BiquadFilterType, hz: number, q = 0.7) {
  const no = ctx.createBiquadFilter()
  no.type = tipo
  // Também aqui: refazer o filtro a cada amostra custava mais que o resto da nota.
  no.frequency.automationRate = 'k-rate'
  no.frequency.value = Math.min(hz, ctx.sampleRate / 2.2)
  no.Q.value = q
  return no
}

export function ganho(ctx: BaseAudioContext, valor: number) {
  const no = ctx.createGain()
  no.gain.value = valor
  return no
}

const ondas = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>()
/** Uma onda pela força de cada harmônico. */
export function onda(ctx: BaseAudioContext, nome: string, harmonicos: number[]): PeriodicWave {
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
export function vibrato(
  ctx: BaseAudioContext,
  alvo: AudioParam,
  t: number,
  hz: number,
  quanto: number,
  espera: number,
) {
  const lento = oscilador(ctx, 'sine', hz)
  const fundo = ctx.createGain()
  fundo.gain.setValueAtTime(0, t + espera)
  fundo.gain.linearRampToValueAtTime(quanto, t + espera + 0.4)
  lento.connect(fundo).connect(alvo)
  return lento
}

// ─── Cordas e saturação ──────────────────────────────────────────────────────

const cordas = new Map<string, AudioBuffer>()
/** Uma corda por nota, guardada: são 3 s de som, e refazê-la a cada toque gastava 0,5 MB. */
function vibrar(taxa: number, n: number, perda: number, maciez: number): AudioBuffer {
  const chave = `${taxa}-${n}-${perda}-${maciez}`
  const pronta = cordas.get(chave)
  if (pronta) return pronta
  const volta = Math.round(taxa / frequencia(n) - 0.5)
  const memoria = new AudioBuffer({ length: Math.floor(taxa * 3), sampleRate: taxa })
  const som = memoria.getChannelData(0)
  let antes = 0
  for (let i = 0; i < som.length; i++) {
    if (i <= volta) {
      antes = antes * maciez + (Math.random() * 2 - 1) * (1 - maciez)
      som[i] = antes
    } else som[i] = (perda * ((som[i - volta] ?? 0) + (som[i - volta - 1] ?? 0))) / 2
  }
  cordas.set(chave, memoria)
  return memoria
}
/**
 * Corda dedilhada (Karplus-Strong), já afinada: um sopro de ruído dando voltas num atraso do tamanho da nota. `perda`
 * perto de 1 soa mais tempo, e `maciez` perto de 1 é dedo em vez de palheta.
 */
export function dedilhar(
  ctx: BaseAudioContext,
  n: number,
  { perda = n > 72 ? 0.994 : 0.9975, maciez = 0.45 }: { perda?: number; maciez?: number } = {},
): AudioBufferSourceNode {
  const corda = ctx.createBufferSource()
  corda.buffer = vibrar(ctx.sampleRate, n, perda, maciez)
  // A volta tem um número inteiro de amostras (e meia, da média): a velocidade corrige o que falta para afinar.
  const volta = ctx.sampleRate / frequencia(n)
  corda.playbackRate.value = (Math.round(volta - 0.5) + 0.5) / volta
  return corda
}

/** Distorção macia: quanto maior, mais suja. */
const curvas = new Map<number, Float32Array<ArrayBuffer>>()
export function saturar(ctx: BaseAudioContext, quanto: number) {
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
// ─── Percussão ───────────────────────────────────────────────────────────────

/** Um tom que cai: bumbo, tons, surdo, conga. */
export function pele(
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
  aoAcabar(fonte, toque)
}

/** Um sopro de ruído filtrado: caixa, chimbal, pandeiro, ganzá. */
export function chiado(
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
  aoAcabar(fonte, toque)
  return toque
}

/** Metal: seis ondas quadradas que não combinam entre si, só com o agudo. */
export function metal(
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
    aoAcabar(fonte, toque)
  }
  return toque
}

export function sino(ctx: BaseAudioContext, saida: AudioNode, t: number, hz: number, dura: number, volume: number) {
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
