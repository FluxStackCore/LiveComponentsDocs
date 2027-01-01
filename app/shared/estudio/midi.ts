// Lê e escreve arquivos .mid (Standard MIDI File), sem biblioteca.
import {
  COMPASSO,
  criarFaixa,
  DADOS,
  ehKit,
  LIMITES,
  type Musica,
  type Nota,
  novoId,
  PECAS,
  type Som,
  TEMPO,
} from './musica'

/** O instrumento do General MIDI que mais se parece com cada som. */
const PROGRAMA: Record<Som, number> = {
  ...{ bateria: 0, percussao: 0, piano: 0, eletrico: 4, orgao: 16, violao: 24, baixo: 33 },
  ...{ grave: 38, cordas: 48, solo: 81, vibrafone: 11, flauta: 73 },
}
/** Onde começa cada família de instrumentos, e o som que a toca aqui. */
const FAMILIAS: [ate: number, som: Som][] = [
  ...([
    [3, 'piano'],
    [7, 'eletrico'],
    [15, 'vibrafone'],
    [23, 'orgao'],
    [31, 'violao'],
    [37, 'baixo'],
  ] as [number, Som][]),
  ...([
    [39, 'grave'],
    [55, 'cordas'],
    [71, 'solo'],
    [79, 'flauta'],
    [87, 'solo'],
    [103, 'cordas'],
    [111, 'violao'],
  ] as [number, Som][]),
  [127, 'vibrafone'],
]
/** Peças que outros programas usam e que não temos: a mais parecida. */
const PARECIDA: Record<number, number> = {
  ...{ 35: 36, 37: 75, 40: 38, 43: 41, 44: 42, 47: 45, 48: 50, 52: 49, 53: 51, 55: 49, 57: 49, 59: 51, 56: 68 },
  ...{ 60: 63, 61: 63, 62: 63, 64: 63, 66: 65, 69: 70, 74: 73, 76: 75, 77: 75, 79: 78, 82: 70 },
}

// ─── Escrever ────────────────────────────────────────────────────────────────

function variavel(valor: number): number[] {
  const bytes = [valor & 0x7f]
  for (let resto = valor >> 7; resto > 0; resto >>= 7) bytes.unshift((resto & 0x7f) | 0x80)
  return bytes
}
const grande = (valor: number, bytes: number) =>
  Array.from({ length: bytes }, (_, i) => (valor >> (8 * (bytes - 1 - i))) & 0xff)
const letras = (texto: string) => [...new TextEncoder().encode(texto)]

interface Evento {
  em: number
  /** Soltar vem antes de tocar no mesmo instante, para a nota repetida não se cortar. */
  ordem: number
  bytes: number[]
}

/** `fim` é o tamanho da música: sem ele, os compassos vazios do final se perdem em outro programa. */
function trilha(eventos: Evento[], fim: number): number[] {
  let antes = 0
  const corpo = eventos
    .sort((a, b) => a.em - b.em || a.ordem - b.ordem)
    .flatMap(({ em, bytes }) => {
      const espera = em - antes
      antes = em
      return [...variavel(espera), ...bytes]
    })
  corpo.push(...variavel(Math.max(0, fim - antes)), 0xff, 0x2f, 0)
  return [...letras('MTrk'), ...grande(corpo.length, 4), ...corpo]
}
const texto = (tipo: number, conteudo: string): Evento => {
  const bytes = letras(conteudo)
  return { em: 0, ordem: 0, bytes: [0xff, tipo, ...variavel(bytes.length), ...bytes] }
}

export function paraMidi(musica: Musica, nomeDaFaixa: (som: Som) => string = (som) => som): Uint8Array<ArrayBuffer> {
  const fim = musica.compassos * COMPASSO
  const comeco = trilha(
    [
      texto(3, musica.nome || 'FluxStack'),
      { em: 0, ordem: 0, bytes: [0xff, 0x51, 3, ...grande(Math.round(60_000_000 / musica.bpm), 3)] },
      { em: 0, ordem: 0, bytes: [0xff, 0x58, 4, 4, 2, 24, 8] },
    ],
    fim,
  )
  const melodicos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15]
  let proximo = 0
  const trilhas = musica.faixas.map((faixa) => {
    const canal = ehKit(faixa.som) ? 9 : (melodicos[proximo++ % melodicos.length] ?? 0)
    const eventos: Evento[] = [
      texto(3, faixa.nome || nomeDaFaixa(faixa.som)),
      { em: 0, ordem: 1, bytes: [0xb0 | canal, 7, Math.round(faixa.volume * 127)] },
      { em: 0, ordem: 1, bytes: [0xb0 | canal, 10, Math.round(64 + faixa.lado * 63)] },
    ]
    if (canal !== 9) eventos.push({ em: 0, ordem: 1, bytes: [0xc0 | canal, PROGRAMA[faixa.som]] })
    for (const { f, i, d, n, v } of musica.notas) {
      if (f !== faixa.id) continue
      eventos.push(
        { em: i, ordem: 3, bytes: [0x90 | canal, n, v] },
        { em: i + d, ordem: 2, bytes: [0x80 | canal, n, 0] },
      )
    }
    return trilha(eventos, fim)
  })
  const cabeca = [
    ...letras('MThd'),
    ...grande(6, 4),
    ...grande(1, 2),
    ...grande(trilhas.length + 1, 2),
    ...grande(TEMPO, 2),
  ]
  return Uint8Array.from([...cabeca, ...comeco, ...trilhas.flat()])
}

// ─── Ler ─────────────────────────────────────────────────────────────────────

export class MidiInvalido extends Error {}

interface Lida {
  canal: number
  programa: number
  nome: string
  notas: { i: number; d: number; n: number; v: number }[]
}

/** Abre um .mid de qualquer programa. Junta por trilha e canal; o que passa dos limites do estúdio fica de fora. */
export function deMidi(bytes: Uint8Array): Musica {
  const dados = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let p = 0
  const byte = () => {
    if (p >= bytes.length) throw new MidiInvalido('fim inesperado')
    return bytes[p++] ?? 0
  }
  const tamanho = () => {
    let valor = 0
    for (let volta = 0; volta < 4; volta++) {
      const parte = byte()
      valor = (valor << 7) | (parte & 0x7f)
      if (!(parte & 0x80)) return valor
    }
    return valor
  }
  const sigla = (em: number) => String.fromCharCode(...bytes.subarray(em, em + 4))
  if (bytes.length < 14 || sigla(0) !== 'MThd') throw new MidiInvalido('não é um arquivo .mid')
  const divisao = dados.getUint16(12)
  if (divisao & 0x8000 || divisao === 0) throw new MidiInvalido('tempo em SMPTE')
  const escala = TEMPO / divisao
  p = 8 + dados.getUint32(4)

  let bpm = 0
  let titulo = ''
  let ultimo = 0
  const lidas = new Map<string, Lida>()
  for (let indice = 0; p + 8 <= bytes.length; indice++) {
    const tipo = sigla(p)
    const fim = Math.min(bytes.length, p + 8 + dados.getUint32(p + 4))
    p += 8
    if (tipo !== 'MTrk') {
      p = fim
      continue
    }
    let agora = 0
    let corrente = 0
    let nome = ''
    const programas = new Map<number, number>()
    const abertas = new Map<number, { i: number; v: number }[]>()
    const faixaDe = (canal: number) => {
      const chave = `${indice}-${canal}`
      let lida = lidas.get(chave)
      if (!lida) lidas.set(chave, (lida = { canal, programa: programas.get(canal) ?? 0, nome, notas: [] }))
      return lida
    }
    while (p < fim) {
      agora += tamanho()
      let estado = byte()
      if (estado < 0x80) {
        if (!corrente) throw new MidiInvalido('evento sem tipo')
        p--
        estado = corrente
      } else if (estado < 0xf0) corrente = estado
      if (estado === 0xff) {
        const meta = byte()
        const quanto = tamanho()
        const conteudo = bytes.subarray(p, p + quanto)
        if (meta === 0x51 && quanto === 3 && !bpm)
          bpm = 60_000_000 / (((conteudo[0] ?? 0) << 16) | ((conteudo[1] ?? 0) << 8) | (conteudo[2] ?? 1))
        if (meta === 3) {
          nome = new TextDecoder().decode(conteudo)
          if (indice === 0) titulo = nome
        }
        p += quanto
      } else if (estado >= 0xf0) {
        p += tamanho()
      } else {
        const canal = estado & 0xf
        const comando = estado >> 4
        const a = byte()
        const b = comando === 0xc || comando === 0xd ? 0 : byte()
        const chave = canal * 128 + a
        if (comando === 0xc) programas.set(canal, a)
        else if (comando === 9 && b > 0) abertas.set(chave, [...(abertas.get(chave) ?? []), { i: agora, v: b }])
        else if (comando === 8 || comando === 9) {
          const aberta = abertas.get(chave)?.shift()
          if (aberta) faixaDe(canal).notas.push({ i: aberta.i, d: agora - aberta.i, n: a, v: aberta.v })
        }
      }
    }
    ultimo = Math.max(ultimo, agora)
    p = fim
  }

  const comNotas = [...lidas.values()].filter(({ notas }) => notas.length > 0).slice(0, LIMITES.faixas)
  if (comNotas.length === 0) throw new MidiInvalido('sem notas')
  const compassos = Math.min(LIMITES.compassos, Math.max(1, Math.ceil((ultimo * escala) / COMPASSO - 0.05)))
  const musica: Musica = {
    ...DADOS,
    nome: titulo.slice(0, LIMITES.nome),
    bpm: Math.round(bpm || 120),
    compassos,
    faixas: [],
    notas: [],
  }
  const notas: Nota[] = []
  for (const [ordem, { canal, programa, nome, notas: doCanal }] of comNotas.entries()) {
    const som = canal === 9 ? kitDe(doCanal) : (FAMILIAS.find(([ate]) => programa <= ate)?.[1] ?? 'piano')
    const faixa = criarFaixa(som, `m${ordem}`, (ordem % 8) + 1, { nome: nome.slice(0, LIMITES.nome) })
    musica.faixas.push(faixa)
    for (const { i, d, n, v } of doCanal) {
      const inicio = Math.round(i * escala)
      if (inicio >= compassos * COMPASSO) continue
      const nota = ehKit(som) ? pecaDe(som, n) : n
      notas.push({ id: novoId(), f: faixa.id, i: inicio, d: Math.max(1, Math.round(d * escala)), n: nota, v })
    }
  }
  musica.notas = notas.sort((a, b) => a.i - b.i).slice(0, LIMITES.notas)
  return musica
}

const temPeca = (kit: keyof typeof PECAS, n: number) => PECAS[kit].some((peca) => peca.n === n)

function kitDe(notas: { n: number }[]): 'bateria' | 'percussao' {
  const daPercussao = notas.filter(({ n }) => temPeca('percussao', PARECIDA[n] ?? n)).length
  return daPercussao > notas.length / 2 ? 'percussao' : 'bateria'
}

function pecaDe(kit: keyof typeof PECAS, n: number): number {
  if (temPeca(kit, n)) return n
  const parecida = PARECIDA[n] ?? n
  if (temPeca(kit, parecida)) return parecida
  return kit === 'bateria' ? 42 : 70
}
