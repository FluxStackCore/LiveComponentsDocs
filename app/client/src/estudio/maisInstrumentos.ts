// Os instrumentos eletrônicos que faltavam, e a reserva dos gravados: o que toca enquanto a gravação não chega.
import type { Som } from '@shared/estudio/musica'
import {
  aoAcabar,
  type Batida,
  chiado,
  dedilhar,
  envelope,
  filtro,
  frequencia,
  ganho,
  onda,
  oscilador,
  pele,
  saturar,
  type Tocador,
  vibrato,
} from './pecasDeSom'

// ─── Sintetizadores ──────────────────────────────────────────────────────────

/** O baixo das festas dos anos 80: uma onda só, e um filtro que assobia e fecha depressa. Forte, ele abre muito mais. */
const acido: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, {
    pico: 0.3 * forca + 0.05,
    ataque: 0.003,
    queda: 1.2,
    sustenta: 0.5,
    solta: 0.06,
  })
  const aberto = Math.min(7000, hz * 3 + 500 + 4200 * forca ** 1.5)
  const fechado = hz * 1.3 + 130
  const corpo = oscilador(ctx, 'sawtooth', hz)
  // Dois em série: o primeiro assobia, o segundo tira o que sobra de agudo.
  const assobio = filtro(ctx, 'lowpass', aberto, 15)
  const abafa = filtro(ctx, 'lowpass', aberto * 1.6, 0.6)
  for (const [no, vezes] of [
    [assobio, 1],
    [abafa, 1.6],
  ] as const) {
    no.frequency.setValueAtTime(aberto * vezes, t)
    no.frequency.setTargetAtTime(fechado * vezes, t, 0.05 + 0.09 * forca)
  }
  corpo.connect(ganho(ctx, 0.35)).connect(assobio).connect(abafa).connect(saturar(ctx, 2.4)).connect(voz.entrada)
  voz.ligar(corpo)
  return voz.soltar
}

/** Três ondas que quase se encontram, um grave por baixo e um filtro que respira. */
const almofada: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 0.17 * forca + 0.03, ataque: 0.35, queda: 2, sustenta: 0.85, solta: 1.1 })
  const inicio = hz + 250
  const abre = filtro(ctx, 'lowpass', inicio, 1.1)
  abre.frequency.setValueAtTime(inicio, t)
  abre.frequency.linearRampToValueAtTime(hz * 1.6 + 700 + 1400 * forca, t + 1.4)
  const respira = oscilador(ctx, 'sine', 0.23 + (n % 5) * 0.03)
  respira.connect(ganho(ctx, 260)).connect(abre.frequency)
  voz.ligar(respira)
  for (const [tipo, desafina] of [
    ['sawtooth', -9],
    ['sawtooth', 8],
    ['triangle', -1200],
  ] as const) {
    const fonte = oscilador(ctx, tipo, hz, desafina)
    fonte.connect(abre)
    voz.ligar(fonte)
  }
  abre.connect(voz.entrada)
  return voz.soltar
}

/** Curto e redondo, com o brilho caindo antes do volume, como um pingo. */
const gotas: Tocador = (ctx, saida, n, forca, t) => {
  const hz = frequencia(n)
  const voz = envelope(ctx, saida, t, { pico: 0.3 * forca, ataque: 0.002, queda: 0.75, sustenta: 0, solta: 0.3 })
  const aberto = Math.min(13000, hz * 5 + 1500 + 5500 * forca)
  const fecha = filtro(ctx, 'lowpass', aberto, 5)
  fecha.frequency.setValueAtTime(aberto, t)
  fecha.frequency.setTargetAtTime(hz * 1.1 + 150, t, 0.055)
  for (const [tipo, desafina, volume] of [
    ['sawtooth', -6, 0.5],
    ['square', 6, 0.35],
    ['sine', 1200, 0.18],
  ] as const) {
    const fonte = oscilador(ctx, tipo, hz, desafina)
    fonte.connect(ganho(ctx, volume)).connect(tipo === 'sine' ? voz.entrada : fecha)
    voz.ligar(fonte)
  }
  fecha.connect(voz.entrada)
  return voz.soltar
}

// ─── Reservas ────────────────────────────────────────────────────────────────

interface Corda {
  pico: number
  solta: number
  perda: number
  /** 0 é a palheta de metal, 1 é o dedo. */
  maciez: number
  /** Até onde vai o agudo, na nota fraca e na forte. */
  brilho: [number, number]
}
const corda =
  ({ pico, solta, perda, maciez, brilho: [fraca, forte] }: Corda): Tocador =>
  (ctx, saida, n, forca, t) => {
    const voz = envelope(ctx, saida, t, { pico: pico * forca, ataque: 0.001, queda: 1, sustenta: 1, solta })
    const fonte = dedilhar(ctx, n, { perda, maciez })
    fonte.connect(filtro(ctx, 'lowpass', fraca + (forte - fraca) * forca)).connect(voz.entrada)
    voz.ligar(fonte)
    return voz.soltar
  }

interface Sopro {
  nome: string
  /** A força de cada harmônico. */
  harmonicos: number[]
  pico: number
  ataque: number
  solta: number
  /** Quantos harmônicos passam, na nota fraca e na forte. */
  brilho: [number, number]
  /** Desafinação da segunda voz, para soar como vários. */
  dupla?: number
}
/** Arco, palheta e bocal: uma onda própria, e o brilho que cresce com a força. */
const sopro =
  ({ nome, harmonicos, pico, ataque, solta, brilho: [fraca, forte], dupla }: Sopro): Tocador =>
  (ctx, saida, n, forca, t) => {
    const hz = frequencia(n)
    const voz = envelope(ctx, saida, t, { pico: pico * forca + 0.03, ataque, queda: 0.4, sustenta: 0.85, solta })
    const aberto = hz * (fraca + (forte - fraca) * forca)
    const abre = filtro(ctx, 'lowpass', aberto * 0.5)
    abre.frequency.setValueAtTime(aberto * 0.5, t)
    abre.frequency.linearRampToValueAtTime(aberto, t + ataque * 1.5)
    abre.connect(voz.entrada)
    for (const desafina of dupla ? [-dupla, dupla] : [0]) {
      const fonte = oscilador(ctx, onda(ctx, nome, harmonicos), hz, desafina)
      if (!dupla) voz.ligar(vibrato(ctx, fonte.detune, t, 5.3, 12, 0.3))
      fonte.connect(abre)
      voz.ligar(fonte)
    }
    return voz.soltar
  }

/** Lâmina batida: cada parte é um tom com o seu volume e o seu tempo, em segundos no dó central. */
const lamina =
  (pico: number, solta: number, partes: [razao: number, volume: number, dura: number][]): Tocador =>
  (ctx, saida, n, forca, t) => {
    const hz = frequencia(n)
    const voz = envelope(ctx, saida, t, { pico: pico * forca, ataque: 0.001, queda: 1, sustenta: 1, solta })
    for (const [razao, volume, dura] of partes) {
      if (hz * razao > 15000) continue
      const fonte = oscilador(ctx, 'sine', hz * razao)
      const toque = ctx.createGain()
      toque.gain.setValueAtTime(razao === 1 ? volume : volume * forca, t)
      toque.gain.setTargetAtTime(0, t, (dura / 3) * 2 ** ((60 - n) / 30))
      fonte.connect(toque).connect(voz.entrada)
      voz.ligar(fonte)
    }
    return voz.soltar
  }

const serra = Array.from({ length: 24 }, (_, k) => 1 / (k + 1))
const metalicos = [0.7, 1, 0.9, 0.75, 0.6, 0.45, 0.35, 0.25, 0.18, 0.12, 0.08, 0.05]

export const MAIS: Partial<Record<Som, Tocador>> = {
  ...{ acido, almofada, gotas },
  cravo: corda({ pico: 0.7, solta: 0.1, perda: 0.998, maciez: 0.05, brilho: [7000, 12000] }),
  guitarra: corda({ pico: 0.8, solta: 0.12, perda: 0.999, maciez: 0.4, brilho: [1800, 5500] }),
  cavaquinho: corda({ pico: 0.8, solta: 0.1, perda: 0.994, maciez: 0.2, brilho: [3500, 9000] }),
  harpa: corda({ pico: 0.8, solta: 0.9, perda: 0.998, maciez: 0.7, brilho: [1500, 5000] }),
  contrabaixo: corda({ pico: 1, solta: 0.12, perda: 0.993, maciez: 0.85, brilho: [500, 1600] }),
  pizzicato: corda({ pico: 0.9, solta: 0.2, perda: 0.97, maciez: 0.7, brilho: [1200, 4000] }),
  distorcida: sopro({
    ...{ nome: 'distorcida', harmonicos: [1, 0.8, 0.9, 0.6, 0.7, 0.5, 0.5, 0.4, 0.3, 0.3, 0.2, 0.2] },
    ...{ pico: 0.16, ataque: 0.004, solta: 0.1, brilho: [8, 16], dupla: 6 },
  }),
  violino: sopro({ nome: 'serra', harmonicos: serra, pico: 0.22, ataque: 0.07, solta: 0.15, brilho: [3, 9] }),
  violoncelo: sopro({ nome: 'serra', harmonicos: serra, pico: 0.26, ataque: 0.08, solta: 0.2, brilho: [4, 14] }),
  clarinete: sopro({
    ...{ nome: 'clarinete', harmonicos: [1, 0.05, 0.6, 0.06, 0.35, 0.07, 0.2, 0.06, 0.1, 0.03, 0.05] },
    ...{ pico: 0.24, ataque: 0.035, solta: 0.1, brilho: [3, 12] },
  }),
  saxofone: sopro({
    ...{ nome: 'saxofone', harmonicos: [0.8, 1, 0.7, 0.5, 0.5, 0.35, 0.25, 0.2, 0.15, 0.1, 0.08] },
    ...{ pico: 0.22, ataque: 0.03, solta: 0.1, brilho: [3, 12] },
  }),
  trompete: sopro({
    ...{ nome: 'trompete', harmonicos: metalicos, pico: 0.22, ataque: 0.025, solta: 0.09, brilho: [2, 14] },
  }),
  metais: sopro({
    ...{ nome: 'trompete', harmonicos: metalicos, pico: 0.17, ataque: 0.04, solta: 0.12, brilho: [2, 11], dupla: 8 },
  }),
  gaita: sopro({
    ...{ nome: 'gaita', harmonicos: [0.6, 1, 0.5, 0.8, 0.4, 0.5, 0.3, 0.3, 0.2, 0.15, 0.1, 0.1] },
    ...{ pico: 0.18, ataque: 0.03, solta: 0.08, brilho: [6, 16] },
  }),
  sanfona: sopro({
    ...{ nome: 'sanfona', harmonicos: [1, 0.7, 0.6, 0.5, 0.45, 0.35, 0.3, 0.25, 0.2, 0.15, 0.12, 0.1] },
    ...{ pico: 0.16, ataque: 0.035, solta: 0.08, brilho: [8, 16], dupla: 9 },
  }),
  coral: sopro({
    ...{ nome: 'coral', harmonicos: [1, 0.7, 0.45, 0.2, 0.08, 0.05, 0.05, 0.04] },
    ...{ pico: 0.18, ataque: 0.12, solta: 0.35, brilho: [3, 6], dupla: 10 },
  }),
  marimba: lamina(0.6, 0.4, [
    [1, 1, 0.9],
    [3.93, 0.35, 0.18],
    [9.4, 0.14, 0.05],
  ]),
  kalimba: lamina(0.17, 0.5, [
    [1, 1, 1.5],
    [5.4, 0.3, 0.12],
  ]),
  caixinha: lamina(0.4, 0.8, [
    [1, 1, 2.2],
    [2.01, 0.3, 1.2],
    [5.4, 0.25, 0.4],
  ]),
}

// ─── O kit eletrônico ────────────────────────────────────────────────────────

const pratos = new WeakMap<BaseAudioContext, AudioBuffer>()
/** Seis ondas quadradas que não combinam, as do chimbal da caixa de ritmo. Somadas uma vez, cada batida é uma fonte só. */
function zumbido(ctx: BaseAudioContext): AudioBuffer {
  let memoria = pratos.get(ctx)
  if (!memoria) {
    memoria = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const canal = memoria.getChannelData(0)
    for (const hz of [205.3, 304.4, 369.6, 522.7, 540, 800])
      for (let i = 0; i < canal.length; i++)
        canal[i] = (canal[i] ?? 0) + (((i * hz) / ctx.sampleRate) % 1 < 0.5 ? 0.16 : -0.16)
    pratos.set(ctx, memoria)
  }
  return memoria
}

function prato(ctx: BaseAudioContext, saida: AudioNode, t: number, corte: number, dura: number, volume: number) {
  const fonte = ctx.createBufferSource()
  fonte.buffer = zumbido(ctx)
  fonte.loop = true
  const toque = ctx.createGain()
  toque.gain.setValueAtTime(volume, t)
  toque.gain.setTargetAtTime(0, t, dura / 5)
  fonte
    .connect(filtro(ctx, 'bandpass', corte, 0.9))
    .connect(filtro(ctx, 'highpass', corte * 0.8))
    .connect(toque)
    .connect(saida)
  fonte.start(t, Math.random() * 0.5)
  fonte.stop(t + dura * 1.6)
  aoAcabar(fonte, toque)
  return toque
}

/** As batidas do kit eletrônico, pelo número da peça. */
export const ELETRONICA: Record<number, Batida> = {
  // O bumbo comprido, que é quase uma nota
  36(ctx, saida, v, t) {
    pele(ctx, saida, t, 150, 49, 0.055, 0.85, 1 * v)
    chiado(ctx, saida, t, 'highpass', 2500, 0.7, 0.006, 0.18 * v)
  },
  38(ctx, saida, v, t) {
    pele(ctx, saida, t, 238, 185, 0.03, 0.14, 0.42 * v)
    pele(ctx, saida, t, 476, 332, 0.03, 0.09, 0.26 * v)
    chiado(ctx, saida, t, 'highpass', 2200, 0.6, 0.2, 0.42 * v)
  },
  // Três palmas juntas e o resto delas
  39(ctx, saida, v, t) {
    for (const atraso of [0, 0.01, 0.02]) chiado(ctx, saida, t + atraso, 'bandpass', 1050, 1.8, 0.009, 1 * v)
    chiado(ctx, saida, t + 0.03, 'bandpass', 1150, 1.1, 0.2, 0.6 * v)
  },
  42: (ctx, saida, v, t) => prato(ctx, saida, t, 9800, 0.06, 0.9 * v).gain,
  46: (ctx, saida, v, t) => prato(ctx, saida, t, 9200, 0.5, 0.75 * v).gain,
  49(ctx, saida, v, t) {
    prato(ctx, saida, t, 7200, 1.7, 0.5 * v)
    chiado(ctx, saida, t, 'highpass', 6500, 0.5, 1.1, 0.13 * v)
  },
  51: (ctx, saida, v, t) => prato(ctx, saida, t, 5600, 0.9, 0.4 * v),
  50: (ctx, saida, v, t) => pele(ctx, saida, t, 245, 165, 0.07, 0.34, 0.75 * v),
  45: (ctx, saida, v, t) => pele(ctx, saida, t, 175, 118, 0.08, 0.42, 0.8 * v),
  41: (ctx, saida, v, t) => pele(ctx, saida, t, 128, 82, 0.09, 0.55, 0.9 * v),
}
