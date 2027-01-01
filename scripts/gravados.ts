/**
 * Prepara os instrumentos gravados do estúdio: baixa as gravações, corta o silêncio, mede a afinação, iguala o volume,
 * emenda o que precisa durar e junta tudo num .mp3 por instrumento, com o lugar de cada nota em `sons/mapa.json`.
 *
 *   bun scripts/gravados.ts <pasta das fontes>                 todos (precisa do ffmpeg)
 *   bun scripts/gravados.ts <pasta das fontes> piano violino   só estes
 *
 * O MP3 é o formato que todo navegador abre. De onde vem cada som, e com que licença: app/client/public/sons/LICENCAS.txt.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import type { Som } from '@shared/estudio/musica'

const TAXA = 44_100
const raiz = join(import.meta.dir, '..')
const destino = join(raiz, 'app/client/src/estudio/sons')
const [pasta = '', ...escolhidos] = process.argv.slice(2)
if (!pasta) throw new Error('uso: gravados.ts <pasta das fontes> [som...]')
const fontes = resolve(pasta)
mkdirSync(destino, { recursive: true })

// ─── De onde vem ─────────────────────────────────────────────────────────────

/** Presos a uma versão, para o resultado ser o mesmo no ano que vem. */
const FONTES = {
  vcsl: 'sgossner/VCSL/7f9e4b50cf48d03092cbcb8091c77bc67cd81409',
  vsco: 'sgossner/VSCO-2-CE/52ceb8232052f43e60090dbdccc6eff7d0252ac2',
  violao: 'freepats/spanish-classical-guitar/6f4eb1b092acc88f5448cea1a0001bd07b971af8',
  limpa: 'freepats/electric-guitar-FSBS-clean/192cf0d9bf2c4ba6ead8e3524ba3f78818e4fe91',
  suja: 'freepats/electric-guitar-FSBS-dist1/bbae17f0ad16f5edd7ec22178d181f3e3f6696fa',
  baixo: 'freepats/electric-bass-YR/8dcb7ea9116f417273ef8c030d15e7b3aa654301',
  sanfona: 'freepats/button-accordion-HN/d70d16456fd99305d1c24c612b205ab38846eb0f',
  mundo: 'freepats/world-percussion/e54eb2912a0d6d4444ab205d52f778e27da0fc96',
  bateria: 'sfzinstruments/virtuosity_drums/9f04cf9a734527edfbb0a4eee1f674e45bbf71bc',
  contrabaixo: 'sfzinstruments/karoryfer.meatbass/ac9e859564bda286ab5ec672d00ff1aa2fef2895',
  violoncelo: 'sfzinstruments/karoryfer-bigcat.cello/6fd75fbfc1dbb3109bf26220ba1adea46188a18b',
  rhodes: 'sfzinstruments/jlearman.jRhodes3c/a61459a0cbf9c8f20d269b68693c656ff352de78',
} as const
const FLUID = 'http://deb.debian.org/debian/pool/main/f/fluid-soundfont/fluid-soundfont_3.1.orig.tar.gz'

type Fonte = keyof typeof FONTES | 'fluid'

interface Gravacao {
  /** Nota, ou número da peça num kit. A oitava do nome do arquivo varia de acervo para acervo: `oitava` acerta. */
  n: number
  /** 0 é a mais fraca. */
  camada: number
  /** `acervo:caminho` quando não é do acervo da receita. */
  arquivo: string
  /** Vários músicos tocando a mesma nota, cada um levado até ela. */
  naipe?: { arquivo: string; n: number }[]
}
interface Receita {
  fonte: Fonte
  gravacoes: Gravacao[]
  /**
   * `solta`: some sozinha, e o fim vira uma emenda que continua sumindo. `sustenta`: dura enquanto a tecla está apertada.
   * `batida`: toca até o fim.
   */
  modo: 'solta' | 'sustenta' | 'batida'
  /** Segundos de cada nota no arquivo. Nas soltas, as agudas encurtam. */
  dura: number
  /** Quantos decibéis abaixo do pico é o começo: arco e sopro nascem devagar, e a nota não pode atrasar. */
  corte?: number
  /** Em quanto tempo cala depois de solta. */
  solta: number
  /** Uma camada só: o brilho acompanha a força na hora. */
  brilho?: boolean
  /** Ajuste do volume, em decibéis, sobre o volume igual para todos. */
  volume?: number
  /** Confia na afinação de quem gravou, em vez de medir: no piano, as notas das pontas são esticadas de propósito. */
  temperado?: boolean
  /** Em quanto tempo o dó central cai a 1/e, quando a gravação é curta demais para medir. */
  some?: number
  /** Ajuste por peça do kit: decibéis, semitons, segundos e outros microfones da mesma batida para somar. */
  pecas?: Record<number, { db?: number; sobe?: number; dura?: number; junto?: string[] }>
}

const SEMITOM: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
/** `C#4` ou `eb2` no padrão em que o dó central é C4. */
function numero(nome: string): number {
  const [, letra = '', acidente = '', oitava = ''] = /([a-g])([#b]?)(-?\d)(?:_|$)/i.exec(nome) ?? []
  const base = SEMITOM[letra.toLowerCase()]
  if (base === undefined) throw new Error(`nota estranha: ${nome}`)
  return base + (acidente === '#' ? 1 : acidente ? -1 : 0) + 12 * (Number(oitava) + 1)
}
/** As notas pelo nome, cada uma em todas as camadas. `desvio` acerta a oitava do acervo. */
const notas = (nomes: string, camadas: string[], arquivo: (nome: string, camada: string) => string, desvio = 0) =>
  nomes
    .split(' ')
    .flatMap((nome) =>
      camadas.map((camada, k): Gravacao => ({ n: numero(nome) + desvio, camada: k, arquivo: arquivo(nome, camada) })),
    )
const batidas = (n: number, camadas: string[][]) =>
  camadas.flatMap((arquivos, camada) => arquivos.map((arquivo): Gravacao => ({ n, camada, arquivo })))
const CORDAS = 'Chordophones/Zithers'
const SOPROS = 'Aerophones'
const LAMINAS = 'Idiophones/Struck Idiophones'
/** As peças da bateria, no microfone do meio; `junto` soma o de perto. */
const peca = (qual: string, resto: string) => `Samples/mid/${qual}/mid_${resto}.flac`
const noChimbal = (quais: string[]) => quais.map((qual) => peca('hh', `hh_${qual}`))
const tambor = (qual: string, resto: string) => `Samples/perc/close/${qual}/${resto}_Close.wav`
const bumbao = (qual: string) => `vcsl:Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_${qual}_Sum.wav`
const naGuitarra = (nome: string, forca: string) => `samples/bridge/${nome}${forca}_01.flac`

const RECEITAS: Partial<Record<Som, Receita>> = {
  bateria: {
    ...{ fonte: 'bateria', modo: 'batida', dura: 0.6, solta: 0.05 },
    gravacoes: [
      ...batidas(36, [[peca('kick', 'kick_snoff_vl2_rr1')], [peca('kick', 'kick_snoff_vl3_rr2')]]),
      ...batidas(36, [[], [], [peca('kick', 'kick_snoff_vl4_rr1'), peca('kick', 'kick_snoff_vl4_rr3')]]),
      ...batidas(38, [[peca('snare', 'snare_center_vl9')], [peca('snare', 'snare_center_vl20')]]),
      ...batidas(38, [[], [], [peca('snare', 'snare_center_vl31'), peca('snare', 'snare_center_vl33')]]),
      ...batidas(
        42,
        [
          ['closed_vl1_rr1', 'closed_vl1_rr2'],
          ['closed_vl3_rr1', 'closed_vl3_rr2'],
        ].map(noChimbal),
      ),
      ...batidas(42, [[], [], noChimbal(['closed_vl4_rr1', 'closed_vl4_rr2'])]),
      ...batidas(46, [noChimbal(['open_vl2_rr1']), [], noChimbal(['open_vl4_rr1'])]),
      ...batidas(49, [[peca('crash', 'crash_crash_vl1_rr1')], [], [peca('crash', 'crash_crash_vl3_rr1')]]),
      ...batidas(51, [[peca('ride', 'ride_ride_vl1_rr1')], [], [peca('ride', 'ride_ride_vl3_rr1')]]),
      ...batidas(50, [[peca('htom', 'htom_center_vl6')], [], [peca('htom', 'htom_center_vl14')]]),
      ...batidas(45, [[peca('htom', 'htom_center_vl5')], [], [peca('htom', 'htom_center_vl13')]]),
      ...batidas(41, [[peca('ltom', 'ltom_center_vl6')], [], [peca('ltom', 'ltom_center_vl14')]]),
      ...batidas(39, [['1', '2', '3'].map((vez) => `vcsl:${LAMINAS}/Claps/Clap_rr${vez}.wav`)]),
    ],
    pecas: {
      36: { dura: 0.5, junto: ['kickmic'] },
      38: { dura: 0.5, junto: ['snaremic'] },
      42: { dura: 0.3, db: -7 },
      46: { dura: 1.3, db: -5 },
      49: { dura: 2.8, db: -4 },
      51: { dura: 1.8, db: -7 },
      50: { dura: 0.8 },
      45: { dura: 0.9, sobe: -4 },
      41: { dura: 1.1 },
      39: { dura: 0.4, db: -2 },
    },
  },
  percussao: {
    ...{ fonte: 'bateria', modo: 'batida', dura: 0.6, solta: 0.05 },
    gravacoes: [
      ...batidas(67, [
        [tambor('agogo', 'Agogo_High_v1_rr1')],
        [],
        [1, 2].map((k) => tambor('agogo', `Agogo_High_v3_rr${k}`)),
      ]),
      ...batidas(68, [
        [tambor('agogo', 'Agogo_Low_v1_rr1')],
        [],
        [1, 2].map((k) => tambor('agogo', `Agogo_Low_v2_rr${k}`)),
      ]),
      ...batidas(75, [
        [tambor('claves', 'Claves1_Hit_v1_rr1')],
        [],
        [1, 2].map((k) => tambor('claves', `Claves1_Hit_v3_rr${k}`)),
      ]),
      // Não achei tamborim em domínio público: é um bongô agudo, afinado para cima.
      ...batidas(65, [
        [tambor('bongoh', 'BongoH_Hit1_v1_rr2')],
        [],
        [1, 4].map((k) => tambor('bongoh', `BongoH_Hit1_v3_rr${k}`)),
      ]),
      // Fraco, só as platinelas; forte, a mão na pele.
      ...batidas(54, [[1, 2].map((k) => tambor('tambourine', `Tamb1_Shake_rr${k}`))]),
      ...batidas(54, [[], [], [1, 2].map((k) => `vcsl:${LAMINAS}/Tambourine 1/Tamb1_Hit_v${k}_rr1_Mid.wav`)]),
      ...batidas(70, [[1, 2].map((k) => tambor('shaker', `LShaker_Shake1U_rr${k}`))]),
      ...batidas(70, [[], [], [1, 2].map((k) => tambor('shaker', `LShaker_Shake1D_rr${k}`))]),
      ...batidas(73, [[1, 2].map((k) => tambor('guiro', `Guiro_Fast_rr${k}`))]),
      ...batidas(78, [
        ['Samples/perc/oh/cuica/Long_p2_Main_vl1_rr1.wav'],
        [],
        ['Samples/perc/oh/cuica/Long_p7_Main_vl1_rr1.wav'],
      ]),
      ...batidas(63, [[tambor('conga', 'Conga_22_HitN_1_50_rr1')], [tambor('conga', 'Conga_22_HitN_51_100_rr1')]]),
      ...batidas(63, [[], [], [1, 2].map((k) => tambor('conga', `Conga_22_HitN_101_127_rr${k}`))]),
      // O surdo é um bumbo de orquestra, de pele grande e baqueta macia.
      ...batidas(87, [[bumbao('v3_rr1')], [], [bumbao('v5_rr1')]]),
      ...batidas(86, [[bumbao('v3_rr2')], [], [bumbao('v5_rr2')]]),
    ],
    pecas: {
      67: { dura: 0.5, db: -4 },
      68: { dura: 0.6, db: -4 },
      75: { dura: 0.25, db: -3 },
      65: { dura: 0.25, sobe: 7, db: -2 },
      54: { dura: 0.35, db: -4 },
      70: { dura: 0.25, db: -6 },
      73: { dura: 0.45, db: -3 },
      78: { dura: 0.5, db: -4 },
      63: { dura: 0.45 },
      86: { dura: 0.28, sobe: 5, db: 2 },
      87: { dura: 1.2, sobe: 5, db: 2 },
    },
  },
  piano: {
    ...{ fonte: 'vcsl', modo: 'solta', dura: 2.2, solta: 0.3, temperado: true },
    gravacoes: notas(
      'C1 F#1 C2 F#2 C3 F#3 C4 F#4 C5 F#5 C6 F#6 C7',
      ['2', '4'],
      (nome, v) => `${CORDAS}/Grand Piano, Steinway B/Sus/JHPiano_Sus_Close_${nome}_vl${v}_rr1.wav`,
    ),
  },
  eletrico: {
    ...{ fonte: 'rhodes', modo: 'solta', dura: 2, solta: 0.25 },
    gravacoes: (
      [
        ...['029__F1 431 279', '035__B1 433 281', '040__E2 435 283', '045__A2 437 285', '050__D3 439 287'],
        ...['055__G3 441 289', '059__B3 443 291', '065__F4 447 295', '071__B4 449 297', '076__E5 451 299'],
        ...['081__A5 453 2101', '086__D6 455 2103', '096__C7 459 2107'],
      ] as const
    ).flatMap((uma) => {
      const [nota = '', ...camadas] = uma.split(' ')
      return camadas.map((qual, camada) => ({
        ...{ n: Number(nota.slice(0, 3)), camada },
        arquivo: `jRhodes3c-looped-flac-sfz/As_${nota}_${qual}-mono.flac`,
      }))
    }),
  },
  orgao: {
    ...{ fonte: 'vcsl', modo: 'sustenta', dura: 2.2, solta: 0.25, corte: 14 },
    gravacoes: notas(
      'C1 F#1 C2 F#2 C3 F#3 C4 F#4 C5 F#5 C6',
      [''],
      (nome) => `${SOPROS}/Edge-blown Aerophones/Pipe Organ/Loud/Rode_Man3Open_${nome}.wav`,
      12,
    ),
  },
  cravo: {
    ...{ fonte: 'vcsl', modo: 'solta', dura: 2, solta: 0.12, volume: -2 },
    gravacoes: notas(
      'D1 F#1 A#1 D2 F#2 A#2 D3 F#3 A#3 D4 F#4 A#4 D5',
      [''],
      (nome) => `${CORDAS}/Harpsichord, English/Sustains/Normal/ZuckermannKitHarpsi_Normal_Sus_${nome}_rr1.wav`,
      12,
    ),
  },
  sanfona: {
    ...{ fonte: 'sanfona', modo: 'sustenta', dura: 2.2, solta: 0.12, corte: 12 },
    gravacoes: notas('B3 D4 F#4 A4 C5 E5 G5 B5 D6 G6', [''], (nome) => `Button Accordion HN ${nome}.flac`, -12),
  },
  violao: {
    ...{ fonte: 'violao', modo: 'solta', dura: 2.4, solta: 0.15, brilho: true },
    gravacoes: notas('E2 A2 D3 G3 B3 E4 G4 B4 E5 A5', [''], (nome) => `samples/${nome}.flac`),
  },
  guitarra: {
    ...{ fonte: 'limpa', modo: 'solta', dura: 2.2, solta: 0.15 },
    gravacoes: [
      ...notas('E2_s1 A2_s2 D3_s3 G3_s4 B3_s5 E4_s6 C5_s6', ['_soft', ''], naGuitarra),
      ...notas('G#5_s6 C#6_s6', ['', ''], naGuitarra).filter(({ camada }) => camada === 1),
    ],
  },
  distorcida: {
    ...{ fonte: 'suja', modo: 'solta', dura: 2.6, solta: 0.1, brilho: true, volume: -2 },
    gravacoes: notas('E2_s1 A2_s2 D3_s3 G3_s4 B3_s5 E4_s6 G4_s6 C5_s6 F5_s6 A#5_s6', [''], naGuitarra),
  },
  // Não achei cavaquinho em domínio público: é um strumstick, também pequeno, de braço curto e cordas de aço.
  cavaquinho: {
    ...{ fonte: 'vcsl', modo: 'solta', dura: 1.7, solta: 0.1, volume: -2 },
    gravacoes: notas(
      '1_G2 2_B2 2_D3 3_F#3 3_A3 3_C#4 3_E4 3_G4',
      ['1', '3'],
      (nome, v) => {
        const [corda, nota] = nome.split('_')
        const vez = nota === 'D3' && v === '1' ? 2 : 1
        return `Chordophones/Composite Chordophones/Strumstick/Finger/Strumstick_Finger_Str${corda}_Main_${nota}_vl${v}_rr${vez}.wav`
      },
      12,
    ),
  },
  harpa: {
    ...{ fonte: 'vcsl', modo: 'solta', dura: 2, solta: 1 },
    gravacoes: notas(
      'D2 A2 E3 B3 F4 C5 G5 D6 A6',
      ['mf', 'f'],
      (nome, v) => `Chordophones/Composite Chordophones/Concert Harp/KSHarp_${nome}_${v}1.wav`,
    ),
  },
  baixo: {
    ...{ fonte: 'baixo', modo: 'solta', dura: 2, solta: 0.1, brilho: true },
    gravacoes: (
      [
        [28, 'E'],
        [31, 'G'],
        [34, 'A#'],
        [37, 'C#'],
        [39, 'D#'],
      ] as const
    ).map(([n, nome]) => ({ n, camada: 0, arquivo: `samples/finger/${nome}.flac` })),
  },
  contrabaixo: {
    ...{ fonte: 'contrabaixo', modo: 'solta', dura: 1.3, solta: 0.12 },
    gravacoes: notas('gb1 c2 gb2 c3 gb3 c4', ['2', '4'], (nome, v) => `Samples/pizz/${nome}_vl${v}_rr1.wav`),
  },
  cordas: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2.6, solta: 0.45, corte: 16 },
    gravacoes: [
      ...notas('C1 G1 D2', ['v1', 'v3'], (nome, v) => `Strings/Cello Section/susvib/susvib_${nome}_${v}_1.wav`, 12),
      ...notas('G2', ['v1', 'v2'], (nome, v) => `Strings/Viola Section/susvib/ViolaEns_susvib_${nome}_${v}_1.wav`, 12),
      ...notas(
        'D3 A3 E4 B4',
        ['v1', 'v2'],
        (nome, v) => `Strings/Violin Section/susVib/VlnEns_susVib_${nome}_${v}.wav`,
        12,
      ),
    ],
  },
  violino: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2.3, solta: 0.2, corte: 14 },
    gravacoes: notas(
      'G3 C4 E4 A4 E5 A5 C6 E6 A6',
      ['p', 'f'],
      (nome, v) => `Strings/Solo Violin/Arco Vib/LLVln_ArcoVib_${nome}_${v}.wav`,
    ),
  },
  violoncelo: {
    ...{ fonte: 'violoncelo', modo: 'sustenta', dura: 2.3, solta: 0.25, corte: 14 },
    gravacoes: notas('C1 Gb1 C2 Gb2 C3 Gb3 C4 Gb4', ['mp', 'f'], (nome, v) => `Samples/sus/${nome}_${v}_d.wav`, 12),
  },
  pizzicato: {
    ...{ fonte: 'vsco', modo: 'batida', dura: 1.2, solta: 0.3 },
    gravacoes: [
      ...notas('C1 G1 D2', ['v1', 'v2'], (nome, v) => `Strings/Cello Section/pizzT/pizzT_${nome}_${v}_RR1.wav`, 12),
      ...notas(
        'G2 D3 A3 E4 B4',
        ['v1', 'v2'],
        (nome, v) => `Strings/Violin Section/Pizz/VlnEns_Pizz_${nome}_${v}_rr1.wav`,
        12,
      ),
    ],
  },
  flauta: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2.4, solta: 0.15, corte: 8, brilho: true },
    gravacoes: notas(
      'C3 E3 A3 C4 E4 A4 C5 E5 A5 C6',
      [''],
      (nome) => `Woodwinds/Flute/susvib/LDFlute_susvib_${nome}_v1_1.wav`,
      12,
    ),
  },
  clarinete: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2, solta: 0.12, corte: 12 },
    gravacoes: notas(
      'D2 F2 A#2 D3 F3 A#3 D4 F4 A#4 D5 F#5',
      ['v1', 'v3'],
      (nome, v) => `Woodwinds/Clarinet/susLong/DCClar_susLong_${nome}_${v}_rr1_sum.wav`,
      12,
    ),
  },
  saxofone: {
    ...{ fonte: 'vcsl', modo: 'sustenta', dura: 2.6, solta: 0.13, corte: 12, brilho: true },
    gravacoes: notas(
      'A#1_var2 D2_var2 F#2_var3 A#2_var4 D3_var1 F#3_var2 A#3_var3 D4_var1 G4_var3 A#4_var2 D5_var3',
      [''],
      (nome) => `${SOPROS}/Reed Aerophones/Tenor Saxophone/Vibrato/BrettTenor_Vib_Main_${nome}.wav`,
      12,
    ),
  },
  trompete: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2.2, solta: 0.12, corte: 12 },
    gravacoes: notas(
      'F2 A2 D#3 G3 A#3 D4 F4 A4 C5',
      ['v1', 'v2'],
      (nome, v) => `Brass/Trumpet/susvib/Sum_SHTrumpet_susvib_${nome}_${v}_rr1.wav`,
      12,
    ),
  },
  metais: {
    ...{ fonte: 'vsco', modo: 'sustenta', dura: 2, solta: 0.15, corte: 9 },
    gravacoes: (
      [
        [41, 'trombone F1', 'trompa G1'],
        [46, 'trombone A#1', 'trompa A#1'],
        [53, 'trombone F2', 'trompa F2', 'trompete F2'],
        [60, 'trombone C3', 'trompa C3', 'trompete C3'],
        [66, 'trombone F3', 'trompete G3', 'trompete D#3'],
        [71, 'trombone F3', 'trompete A#3', 'trompete G3'],
        [76, 'trompete F4', 'trompete D4'],
        [82, 'trompete A4', 'trompete C5'],
      ] as const
    ).flatMap(([n, ...musicos]) =>
      ['v1', 'v3'].map((v, camada): Gravacao => {
        const naipe = musicos.map((musico) => {
          const [qual = '', nome = ''] = musico.split(' ')
          const arquivo = {
            trombone: `Brass/Tenor Trombone/sus/tenortbn_sus_${nome}_${v}_1.wav`,
            trompa: `Brass/F Horn/sus/MOHorn_sus_${nome}_${v}_1.wav`,
            trompete: `Brass/Trumpet/sus/Sum_SHTrumpet_sus_${nome}_${v}_rr1.wav`,
          }[qual]
          return { arquivo: arquivo ?? '', n: numero(nome) + 12 }
        })
        return { n, camada, arquivo: '', naipe }
      }),
    ),
  },
  gaita: {
    ...{ fonte: 'vcsl', modo: 'sustenta', dura: 2.4, solta: 0.12, corte: 12, brilho: true },
    gravacoes: notas(
      'C2 G2 C3 E3 G3 C4 E4 G4 C5 E5 G5 C6',
      [''],
      (nome) => `${SOPROS}/Free Aerophones/Harmonica-Hohner-Super64/Sustains/Vib/Hohner-Super64_Vib_${nome}.wav`,
      12,
    ),
  },
  vibrafone: {
    ...{ fonte: 'vcsl', modo: 'solta', dura: 2, solta: 0.9 },
    gravacoes: notas(
      'F2 A2 E3 B3 F4 C5 E5',
      ['soft_v2', 'hard_v3'],
      (nome, v) => {
        const [baqueta = '', qual] = v.split('_')
        const pasta = `${baqueta[0]?.toUpperCase()}${baqueta.slice(1)} Mallets`
        return `${LAMINAS}/Vibraphone/${pasta}/Vibes_${baqueta}_${nome}_${qual}_rr1_Main.wav`
      },
      12,
    ),
  },
  marimba: {
    ...{ fonte: 'vcsl', modo: 'batida', dura: 1.3, solta: 0.5 },
    gravacoes: notas(
      'F1 C2 G2 B2 F3 C4 G4 B4 F5 C6',
      ['soft', 'loud'],
      (nome, v) => `${LAMINAS}/Marimba/Marimba_hit_Outrigger_${nome}_${v}_01.wav`,
      12,
    ),
  },
  caixinha: {
    ...{ fonte: 'fluid', modo: 'solta', dura: 0.8, solta: 0.8, brilho: true, temperado: true },
    gravacoes: (
      [
        ...[
          [44, 'G#3'],
          [50, 'D4'],
          [55, 'G4'],
          [60, 'C5'],
          [64, 'E5'],
          [70, 'A#5'],
        ],
        ...[
          [73, 'C#6'],
          [77, 'F6'],
          [79, 'G8'],
          [88, 'E7'],
          [90, 'F#7'],
        ],
      ] as [number, string][]
    ).map(([n, nome]) => ({ n, camada: 0, arquivo: `Music Box ${nome}` })),
  },
  coral: {
    ...{ fonte: 'fluid', modo: 'sustenta', dura: 2.6, solta: 0.4, corte: 8, brilho: true },
    gravacoes: (
      [
        ...[
          [42, 'F#3'],
          [48, 'C4'],
          [54, 'F#4'],
          [60, 'C5'],
          [66, 'F#5'],
          [72, 'C6'],
          [78, 'F#6'],
        ],
      ] as [number, string][]
    ).map(([n, nome]) => ({ n, camada: 0, arquivo: `Ahh Choir ${nome}(L)` })),
  },
}

// ─── Trazer ──────────────────────────────────────────────────────────────────

async function baixar(endereco: string, arquivo: string): Promise<string> {
  if (existsSync(arquivo)) return arquivo
  mkdirSync(dirname(arquivo), { recursive: true })
  for (let vez = 1; ; vez++) {
    try {
      const resposta = await fetch(endereco, { signal: AbortSignal.timeout(300_000) })
      if (!resposta.ok) throw new Error(String(resposta.status))
      // Com outro nome até acabar: um arquivo pela metade não pode passar por pronto.
      writeFileSync(`${arquivo}.parte`, new Uint8Array(await resposta.arrayBuffer()))
      renameSync(`${arquivo}.parte`, arquivo)
      return arquivo
    } catch (erro) {
      if (vez === 4) throw new Error(`${endereco}: ${erro instanceof Error ? erro.message : 'rede'}`)
      await Bun.sleep(1500 * vez)
    }
  }
}

async function rodar(comando: string[], entrada?: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const processo = Bun.spawn(comando, { stdin: entrada ?? 'ignore', stdout: 'pipe', stderr: 'pipe' })
  const [saida, erro] = await Promise.all([
    new Response(processo.stdout).arrayBuffer(),
    new Response(processo.stderr).text(),
  ])
  if ((await processo.exited) !== 0) throw new Error(`${comando.join(' ')}\n${erro.slice(-1500)}`)
  return new Uint8Array(saida)
}

/** Um lado só: a soma dos dois microfones apaga frequências da sala. */
async function abrir(arquivo: string): Promise<Float32Array> {
  const filtros = 'pan=mono|c0=c0,aresample=44100:resampler=soxr'
  const bytes = await rodar(['ffmpeg', '-v', 'error', '-i', arquivo, '-af', filtros, '-f', 'f32le', '-'])
  return new Float32Array(bytes.buffer)
}

let fluid: DataView | undefined
/** Uma amostra de dentro do SoundFont, pelo nome. Formato: sfspec 2.04. */
async function doFluid(nome: string): Promise<Float32Array> {
  if (!fluid) {
    const arquivo = join(fontes, 'fluid-soundfont-3.1/FluidR3_GM.sf2')
    if (!existsSync(arquivo)) {
      await rodar(['tar', 'xzf', await baixar(FLUID, join(fontes, 'fluid.tar.gz')), '-C', fontes])
    }
    fluid = new DataView(readFileSync(arquivo).buffer as ArrayBuffer)
  }
  const dados = fluid
  const sigla = (em: number) => String.fromCharCode(...[0, 1, 2, 3].map((k) => dados.getUint8(em + k)))
  const achar = (de: number, ate: number, qual: string): [de: number, ate: number] => {
    for (let em = de; em < ate; ) {
      const tamanho = dados.getUint32(em + 4, true)
      const lista = sigla(em) === 'LIST'
      if ((lista ? sigla(em + 8) : sigla(em)) === qual) return [em + (lista ? 12 : 8), em + 8 + tamanho]
      em += 8 + tamanho + (tamanho & 1)
    }
    throw new Error(`sem ${qual} no SoundFont`)
  }
  const [som] = achar(...achar(12, dados.byteLength, 'sdta'), 'smpl')
  const [de, ate] = achar(...achar(12, dados.byteLength, 'pdta'), 'shdr')
  for (let em = de; em < ate; em += 46) {
    const bytes = Array.from({ length: 20 }, (_, k) => dados.getUint8(em + k))
    if (String.fromCharCode(...bytes.slice(0, bytes.indexOf(0))) !== nome) continue
    const [comeco, fim, , , taxa] = [20, 24, 28, 32, 36].map((k) => dados.getUint32(em + k, true))
    if (comeco === undefined || fim === undefined || !taxa) break
    const cru = new Float32Array(fim - comeco)
    for (let i = 0; i < cru.length; i++) cru[i] = dados.getInt16(som + (comeco + i) * 2, true) / 32768
    const entrada = ['-f', 'f32le', '-ar', String(taxa), '-ac', '1', '-i', '-', '-ar', String(TAXA), '-f', 'f32le', '-']
    return new Float32Array((await rodar(['ffmpeg', '-v', 'error', ...entrada], new Uint8Array(cru.buffer))).buffer)
  }
  throw new Error(`sem a amostra ${nome}`)
}

async function trazer(daReceita: Fonte, endereco: string): Promise<Float32Array> {
  const [, acervo, arquivo = endereco] = /^(\w+):(.+)$/.exec(endereco) ?? []
  const fonte = (acervo as Fonte | undefined) ?? daReceita
  if (fonte === 'fluid') return doFluid(arquivo)
  const caminho = arquivo.split('/').map(encodeURIComponent).join('/')
  return abrir(
    await baixar(`https://raw.githubusercontent.com/${FONTES[fonte]}/${caminho}`, join(fontes, fonte, arquivo)),
  )
}

// ─── Medir ───────────────────────────────────────────────────────────────────

const hzDe = (n: number) => 440 * 2 ** ((n - 69) / 12)
const notaDe = (hz: number) => 69 + 12 * Math.log2(hz / 440)
const db = (valor: number) => 10 ** (valor / 20)

function forca(som: Float32Array, de: number, ate: number): number {
  let soma = 0
  const [inicio, fim] = [Math.max(0, Math.round(de)), Math.min(som.length, Math.round(ate))]
  for (let i = inicio; i < fim; i++) soma += (som[i] ?? 0) ** 2
  return Math.sqrt(soma / Math.max(1, fim - inicio))
}

/** Passa-altas ou realce dos agudos (fórmulas de Robert Bristow-Johnson). */
function filtrar(som: Float32Array, tipo: 'grave' | 'agudo', hz: number, ganho = 0): Float32Array {
  const w = (2 * Math.PI * hz) / TAXA
  const [cos, alfa, a] = [Math.cos(w), Math.sin(w) / Math.SQRT2, 10 ** (ganho / 40)]
  const r = 2 * Math.sqrt(a) * alfa
  const [b0, b1, b2, a0, a1, a2] =
    tipo === 'grave'
      ? [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alfa, -2 * cos, 1 - alfa]
      : [
          ...[a * (a + 1 + (a - 1) * cos + r), -2 * a * (a - 1 + (a + 1) * cos), a * (a + 1 + (a - 1) * cos - r)],
          ...[a + 1 - (a - 1) * cos + r, 2 * (a - 1 - (a + 1) * cos), a + 1 - (a - 1) * cos - r],
        ]
  const saida = new Float32Array(som.length)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  for (let i = 0; i < som.length; i++) {
    const x = som[i] ?? 0
    const y = ((b0 ?? 0) * x + (b1 ?? 0) * x1 + (b2 ?? 0) * x2 - (a1 ?? 0) * y1 - (a2 ?? 0) * y2) / (a0 ?? 1)
    ;[x2, x1, y2, y1] = [x1, x, y1, y]
    saida[i] = y
  }
  return saida
}

/** O volume que o ouvido sente, mais ou menos: o trecho mais forte de 300 ms, com menos grave e mais agudo. */
function volumeDe(som: Float32Array, janela = 0.3): number {
  const ouvido = filtrar(filtrar(som, 'grave', 90), 'agudo', 1600, 4)
  let maior = 0
  for (let em = 0; em < Math.max(1, ouvido.length - janela * TAXA * 0.5); em += TAXA * 0.05)
    maior = Math.max(maior, forca(ouvido, em, em + janela * TAXA))
  return maior
}

/** A altura, perto da nota esperada, pela repetição da onda. Mediana de vários pontos: o vibrato passa pelos dois lados. */
function afinacao(som: Float32Array, esperada: number, de: number, ate: number): number | null {
  const achadas: number[] = []
  const periodo = TAXA / hzDe(esperada)
  const janela = Math.round(Math.max(periodo * 6, TAXA * 0.04))
  for (let em = de; em + janela + periodo * 1.1 < ate; em += TAXA * 0.045) {
    const inicio = Math.round(em)
    const combina = (atraso: number) => {
      let [ab, aa, bb] = [0, 0, 0]
      for (let i = inicio; i < inicio + janela; i++) {
        const [a, b] = [som[i] ?? 0, som[i + atraso] ?? 0]
        ab += a * b
        aa += a * a
        bb += b * b
      }
      return ab / Math.sqrt(aa * bb || 1)
    }
    let melhor = 0
    let valor = -1
    for (let atraso = Math.floor(periodo * 0.93); atraso <= Math.ceil(periodo * 1.07); atraso++) {
      const agora = combina(atraso)
      if (agora > valor) [melhor, valor] = [atraso, agora]
    }
    if (valor < 0.75) continue
    const [antes, depois] = [combina(melhor - 1), combina(melhor + 1)]
    const pico = melhor + (antes - depois) / (2 * (antes - 2 * valor + depois) || 1)
    achadas.push(notaDe(TAXA / pico))
  }
  if (achadas.length === 0) return null
  return achadas.sort((a, b) => a - b)[Math.floor(achadas.length / 2)] ?? null
}

// ─── Cortar e emendar ────────────────────────────────────────────────────────

/** Tira o que vem antes do ataque, com uma entrada suave: quanto mais alto o corte, mais longa. */
function cortarComeco(som: Float32Array, corte: number): Float32Array {
  const passo = Math.round(TAXA * 0.002)
  let pico = 0
  for (let em = 0; em < som.length; em += passo) pico = Math.max(pico, forca(som, em, em + passo * 4))
  let comeco = 0
  while (comeco < som.length && forca(som, comeco, comeco + passo) < pico * db(-corte)) comeco += passo
  const entrada = Math.round(TAXA * (corte > 20 ? 0.003 : 0.012))
  const saida = som.slice(Math.max(0, comeco - entrada))
  for (let i = 0; i < entrada; i++) saida[i] = (saida[i] ?? 0) * (i / entrada)
  return saida
}

interface Nota {
  som: Float32Array
  /** Onde a emenda volta, em amostras. 0 é sem emenda. */
  volta: number
  /** Em quanto tempo a nota cai a 1/e depois da volta. 0 é não cair. */
  some: number
  /** Quanto os dois lados da emenda combinam, de -1 a 1. */
  emenda: number
}

/** Iguala o volume do trecho que vai se repetir, tirando a queda ou o balanço do músico. */
function aplainar(som: Float32Array, de: number, ate: number) {
  const meia = TAXA * 0.17
  const alvo = forca(som, de - meia, de + meia)
  const passo = Math.round(TAXA * 0.01)
  const ganhos: number[] = []
  for (let em = de; em <= ate + passo; em += passo)
    ganhos.push(Math.min(4, alvo / (forca(som, em - meia, Math.min(som.length, em + meia)) || 1)))
  for (let i = de; i < ate; i++) {
    const onde = (i - de) / passo
    const [antes, depois] = [ganhos[Math.floor(onde)] ?? 1, ganhos[Math.ceil(onde)] ?? 1]
    som[i] = (som[i] ?? 0) * (antes + (depois - antes) * (onde % 1))
  }
}

/** Acha o par de pontos mais parecido e mistura um no outro, para o fim cair no começo sem estalo. */
function emendar(cru: Float32Array, n: number, dura: number, cai: boolean): Nota {
  const fim = Math.min(cru.length - 1, Math.round(dura * TAXA))
  const periodo = TAXA / hzDe(n)
  // A volta fica depois do ataque; as curtas dão menos lugar para escolher.
  const primeira = Math.round(fim * (cai ? 0.42 : 0.25))
  const ultima = Math.round(Math.max(primeira + periodo * 2, fim - TAXA * (cai ? 0.25 : 0.45)))
  const som = cru.slice(0, fim)
  let some = 0
  if (cai) {
    // Quanto a nota cai por segundo, olhando também o que vem depois do corte.
    const ate = Math.min(cru.length, fim + TAXA * 1.5)
    const pontos: [t: number, v: number][] = []
    for (let em = primeira; em + TAXA * 0.1 < ate; em += TAXA * 0.05)
      pontos.push([em / TAXA, Math.log(forca(cru, em, em + TAXA * 0.1) + 1e-7)])
    const [mt, mv] = [0, 1].map((k) => pontos.reduce((soma, ponto) => soma + (ponto[k] ?? 0), 0) / pontos.length)
    const cima = pontos.reduce((soma, [t, v]) => soma + (t - (mt ?? 0)) * (v - (mv ?? 0)), 0)
    const baixo = pontos.reduce((soma, [t]) => soma + (t - (mt ?? 0)) ** 2, 0)
    some = Math.min(12, Math.max(0.06, -baixo / Math.min(-1e-6, cima)))
  }
  aplainar(som, primeira, fim)

  // Compara o mesmo trecho que vai ser misturado: se ele combina inteiro, a mistura não abre buraco no volume.
  const mistura = Math.round(Math.min(TAXA * 0.1, primeira * 0.9, (fim - ultima) * 0.9))
  let [volta, emenda] = [primeira, -1]
  for (let em = primeira; em < ultima; em++) {
    let [ab, aa, bb] = [0, 0, 0]
    for (let i = 1; i <= mistura; i += 5) {
      const [a, b] = [som[fim - i] ?? 0, som[em - i] ?? 0]
      ab += a * b
      aa += a * a
      bb += b * b
    }
    const combina = ab / Math.sqrt(aa * bb || 1)
    if (combina > emenda) [volta, emenda] = [em, combina]
  }
  // Partes que não combinam perdem força ao se misturar: a conta devolve o que some no meio.
  for (let i = 1; i <= mistura; i++) {
    const entra = 1 - i / mistura
    const [a, b] = [Math.cos((entra * Math.PI) / 2), Math.sin((entra * Math.PI) / 2)]
    const conta = Math.sqrt(1 + 2 * a * b * Math.max(0, emenda))
    som[fim - i] = ((som[fim - i] ?? 0) * a + (som[volta - i] ?? 0) * b) / conta
  }
  // O que vem depois do fim é o que vem depois da volta: o navegador e o MP3 olham um pouco além.
  const folga = Math.round(TAXA * 0.03)
  const saida = new Float32Array(fim + folga)
  saida.set(som)
  for (let i = 0; i < folga; i++) saida[fim + i] = (som[volta + i] ?? 0) * (1 - i / folga)
  return { som: saida, volta, some, emenda }
}

function terminar(cru: Float32Array, dura: number): Nota {
  // Acaba quando some de vez, ou no tempo dado.
  const pico = forca(cru, 0, TAXA * 0.05)
  let fim = Math.min(cru.length, Math.round(dura * TAXA))
  while (fim > TAXA * 0.06 && forca(cru, fim - TAXA * 0.02, fim) < pico * db(-50)) fim -= TAXA * 0.01
  const som = cru.slice(0, Math.round(fim))
  const some = Math.round(Math.min(som.length * 0.5, TAXA * 0.25))
  for (let i = 0; i < some; i++) som[som.length - 1 - i] = (som[som.length - 1 - i] ?? 0) * (i / some) ** 1.5
  return { som, volta: 0, some: 0, emenda: 1 }
}

// ─── Montar ──────────────────────────────────────────────────────────────────

/** Um pulso no começo do arquivo. Cada navegador acrescenta um silêncio diferente ao abrir um MP3: por ele se acerta o resto. */
const PULSO_S = 0.05
const COMECO_S = 0.15
const ESPACO_S = 0.04

interface Pronta extends Gravacao, Nota {
  afinada: number
}

/** Leva o som para outra altura, com interpolação cúbica. */
function esticar(som: Float32Array, vezes: number): Float32Array {
  const saida = new Float32Array(Math.floor((som.length - 3) / vezes))
  for (let i = 0; i < saida.length; i++) {
    const onde = i * vezes
    const k = Math.floor(onde)
    const f = onde - k
    const [a, b, c, d] = [som[k - 1] ?? 0, som[k] ?? 0, som[k + 1] ?? 0, som[k + 2] ?? 0]
    saida[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  }
  return saida
}

function somar(partes: Float32Array[], atrasos: number[]): Float32Array {
  const saida = new Float32Array(Math.min(...partes.map(({ length }) => length)))
  partes.forEach((parte, k) => {
    const atraso = Math.round((atrasos[k] ?? 0) * TAXA)
    for (let i = atraso; i < saida.length; i++) saida[i] = (saida[i] ?? 0) + (parte[i - atraso] ?? 0)
  })
  return saida
}

async function juntarNaipe(receita: Receita, { n, naipe = [] }: Gravacao): Promise<Float32Array> {
  const partes = await Promise.all(
    naipe.map(async (musico, k) => {
      const som = filtrar(cortarComeco(await trazer(receita.fonte, musico.arquivo), receita.corte ?? 12), 'grave', 40)
      const medida = afinacao(som, musico.n, TAXA * 0.06, TAXA * 1.6) ?? musico.n
      // Uns centésimos de diferença entre os músicos, para soar como vários.
      const pronto = esticar(som, 2 ** ((n - medida + [0, 0.05, -0.04][k]!) / 12))
      const volume = volumeDe(pronto)
      return pronto.map((x) => (x * 0.1) / volume)
    }),
  )
  return somar(partes, [0, 0.012, 0.007])
}

async function preparar(receita: Receita, gravacao: Gravacao): Promise<Pronta> {
  const { modo, corte = modo === 'sustenta' ? 22 : 34 } = receita
  const ajuste = receita.pecas?.[gravacao.n]
  const outros = (ajuste?.junto ?? []).map((microfone) => gravacao.arquivo.replaceAll(/\bmid(?=[/_])/g, microfone))
  const inteiro = gravacao.naipe
    ? await juntarNaipe(receita, gravacao)
    : somar(await Promise.all([gravacao.arquivo, ...outros].map((uma) => trazer(receita.fonte, uma))), [])
  const cru = cortarComeco(inteiro, corte)
  if (receita.pecas) {
    const pronta = terminar(filtrar(cru, 'grave', 28), ajuste?.dura ?? receita.dura)
    return { ...gravacao, ...pronta, afinada: gravacao.n - (ajuste?.sobe ?? 0) }
  }
  const limpo = filtrar(cru, 'grave', hzDe(gravacao.n) * 0.6)
  const medida = receita.temperado ? null : afinacao(limpo, gravacao.n, TAXA * 0.06, Math.min(limpo.length, TAXA * 1.6))
  const afinada = medida ?? gravacao.n
  // As agudas somem antes.
  const dura =
    modo === 'sustenta' ? receita.dura : receita.dura * Math.min(1.25, Math.max(0.42, 2 ** ((60 - gravacao.n) / 30)))
  const pronta = modo === 'batida' ? terminar(limpo, dura) : emendar(limpo, afinada, dura, modo === 'solta')
  if (receita.some) pronta.some = receita.some * 2 ** ((60 - gravacao.n) / 30)
  return { ...gravacao, ...pronta, afinada }
}

const casas = (valor: number, quantas: number) => Number(valor.toFixed(quantas))

interface NoMapa {
  volume: number
  solta: number
  brilho: boolean
  notas: number[][]
}

async function montar(som: Som, receita: Receita): Promise<NoMapa> {
  const prontas: Pronta[] = []
  for (let k = 0; k < receita.gravacoes.length; k += 6)
    prontas.push(...(await Promise.all(receita.gravacoes.slice(k, k + 6).map((uma) => preparar(receita, uma)))))

  const maiorCamada = Math.max(...prontas.map(({ camada }) => camada))
  for (const pronta of prontas) {
    const kit = receita.pecas !== undefined
    const volume = volumeDe(pronta.som, kit ? 0.05 : 0.3)
    const ganho = (0.1 / volume) * db(receita.pecas?.[pronta.n]?.db ?? 0)
    for (let i = 0; i < pronta.som.length; i++) pronta.som[i] = (pronta.som[i] ?? 0) * ganho
  }
  // O arquivo usa a faixa toda do MP3, e o mapa diz quanto baixar para chegar ao volume dos outros.
  const pico = prontas.reduce((maior, { som }) => som.reduce((m, x) => Math.max(m, Math.abs(x)), maior), 0)
  const escala = 0.89 / pico

  const total = prontas.reduce((soma, pronta) => soma + pronta.som.length + ESPACO_S * TAXA, COMECO_S * TAXA)
  const tira = new Float32Array(Math.ceil(total + TAXA * 0.1))
  for (let i = -60; i <= 60; i++) tira[PULSO_S * TAXA + i] = 0.95 * Math.exp(-((i / 14) ** 2))
  let em = Math.round(COMECO_S * TAXA)
  const linhas = prontas.map((pronta) => {
    for (let i = 0; i < pronta.som.length; i++) tira[em + i] = (pronta.som[i] ?? 0) * escala
    const inicio = em
    em += pronta.som.length + Math.round(ESPACO_S * TAXA)
    const fim = pronta.volta ? pronta.som.length - Math.round(TAXA * 0.03) : pronta.som.length
    console.log(
      `  ${som} ${pronta.n}/${pronta.camada}`.padEnd(24),
      `${((pronta.afinada - pronta.n) * 100).toFixed(0).padStart(5)} cents`,
      `${(pronta.som.length / TAXA).toFixed(2)} s`,
      pronta.volta ? `emenda ${pronta.emenda.toFixed(3)} some ${pronta.some.toFixed(2)}` : '',
    )
    const linha = [pronta.n, pronta.camada, casas(pronta.afinada, 3), casas(inicio / TAXA, 5), casas(fim / TAXA, 5)]
    return pronta.volta ? [...linha, casas(pronta.volta / TAXA, 6), casas(pronta.some, 2)] : linha
  })
  const arquivo = join(destino, `${som}.mp3`)
  const taxa = ['-c:a', 'libmp3lame', '-q:a', '5', '-map_metadata', '-1', '-id3v2_version', '0']
  const entrada = ['-f', 'f32le', '-ar', String(TAXA), '-ac', '1', '-i', '-']
  await rodar(['ffmpeg', '-v', 'error', '-y', ...entrada, ...taxa, arquivo], new Uint8Array(tira.buffer))
  const aberto = (tira.length * 4 * (48_000 / TAXA)) / 1e6
  console.log(
    `${som}: ${(Bun.file(arquivo).size / 1024).toFixed(0)} KB, ${aberto.toFixed(1)} MB aberto, ${maiorCamada + 1} camada(s)`,
  )
  return {
    volume: casas(db(receita.volume ?? 0) / escala, 4),
    solta: receita.solta,
    brilho: receita.brilho ?? false,
    notas: linhas,
  }
}

const caminhoDoMapa = join(destino, 'mapa.json')
const mapa: Record<string, NoMapa> = existsSync(caminhoDoMapa) ? JSON.parse(readFileSync(caminhoDoMapa, 'utf8')) : {}
for (const [som, receita] of Object.entries(RECEITAS) as [Som, Receita][]) {
  if (escolhidos.length > 0 && !escolhidos.includes(som)) continue
  mapa[som] = await montar(som, receita)
}
const linhas = Object.keys(RECEITAS).flatMap((som) =>
  mapa[som] ? [`  ${JSON.stringify(som)}: ${JSON.stringify(mapa[som])}`] : [],
)
writeFileSync(caminhoDoMapa, `{\n${linhas.join(',\n')}\n}\n`)
