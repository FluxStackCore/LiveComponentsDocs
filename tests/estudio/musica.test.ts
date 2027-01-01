import { describe, expect, it } from 'bun:test'
import { EXEMPLOS } from '@shared/estudio/exemplos'
import { deMidi, MidiInvalido, paraMidi } from '@shared/estudio/midi'
import {
  COMPASSO,
  corrido,
  criarFaixa,
  DADOS,
  dobrar,
  ehKit,
  LIMITES,
  limparFaixa,
  limparMusica,
  limparNota,
  type Musica,
  type Nota,
  type Padrao,
  partitura,
  PECAS,
  SONS,
} from '@shared/estudio/musica'

/** O que se ouve, com a faixa pela ordem dela: os ids mudam ao passar por um .mid. */
function ouve(musica: Musica) {
  const ordem = new Map(musica.faixas.map(({ id }, k) => [id, k]))
  return partitura(musica)
    .todas()
    .map(({ f, i, d, n, v }) => [ordem.get(f), i, d, n, v].join())
    .sort()
}
/** Uma faixa de piano com um padrão só, do tamanho da música. */
const musicaDe = (compassos: number, notas: Partial<Nota>[], mais: Partial<Musica> = {}): Musica => ({
  ...{ ...DADOS, compassos, faixas: [criarFaixa('piano', 'f1')], secoes: [] },
  padroes: [{ id: 'p1', f: 'f1', nome: '', c: compassos }],
  blocos: [{ id: 'b1', p: 'p1', em: 0, c: compassos, de: 0 }],
  notas: notas.map((nota, k) => ({ id: `n${k}`, p: 'p1', i: 0, d: 12, n: 60, v: 90, ...nota })),
  ...mais,
})
const lugares = ({ blocos }: Musica) => blocos.map(({ p, em, c }) => [p, em, c])

describe('o que chega de fora', () => {
  const padroes = new Map<string, Padrao>([['p1', { id: 'p1', f: 'f1', nome: '', c: 1 }]])
  it('nota fora do padrão ou de padrão que não existe fica de fora', () => {
    const boa = { id: 'a', p: 'p1', i: 0, d: 12, n: 60, v: 100 }
    expect(limparNota(boa, padroes)).toEqual(boa)
    for (const ruim of [{ p: 'outro' }, { i: COMPASSO }, { i: -5 }, { i: Number.NaN }, { id: '<b>' }, { id: 7 }]) {
      expect(limparNota({ ...boa, ...ruim }, padroes)).toBeNull()
    }
    expect(limparNota(null, padroes)).toBeNull()
  })
  it('valores fora do limite voltam para dentro', () => {
    const nota = limparNota({ id: 'a', p: 'p1', i: 180.4, d: 9e9, n: 900, v: 0 }, padroes)
    expect(nota).toEqual({ id: 'a', p: 'p1', i: 180, d: 12, n: 127, v: 1 })
    const faixa = limparFaixa(
      { id: 'x', volume: 7, lado: -3, som: 'nada', nome: `a${'b'.repeat(90)}` },
      criarFaixa('piano', 'f1'),
    )
    expect(faixa).toMatchObject({ id: 'f1', volume: 1, lado: -1, som: 'piano' })
    expect(faixa.nome).toHaveLength(LIMITES.nome)
  })
  it('música inteira: limites, ids repetidos e lixo', () => {
    const faixasDemais = Array.from({ length: 40 }, (_, i) => criarFaixa('piano', `f${i}`))
    const notasDemais = Array.from({ length: LIMITES.notas + 5 }, (_, i) => ({
      id: `n${i}`,
      f: 'f1',
      i: 0,
      d: 1,
      n: 60,
      v: 90,
    }))
    const limpa = limparMusica({
      compassos: 999,
      bpm: 'x',
      escala: '__proto__',
      faixas: faixasDemais,
      notas: notasDemais,
    })
    expect(limpa.faixas).toHaveLength(LIMITES.faixas)
    expect(limpa.notas).toHaveLength(LIMITES.notas)
    expect(limpa).toMatchObject({ compassos: LIMITES.compassos, bpm: DADOS.bpm, escala: 'todas' })
    expect(limparMusica([1, 2])).toEqual({ ...DADOS, faixas: [], padroes: [], blocos: [], secoes: [], notas: [] })
  })
})

describe('tempo', () => {
  it('dá a volta no trecho, e a contagem vem antes do começo', () => {
    const trecho = { de: 100, ate: 300 }
    expect([dobrar(50, trecho), dobrar(299, trecho), dobrar(300, trecho), dobrar(750, trecho)]).toEqual([
      50, 299, 100, 150,
    ])
    const transporte = { tocando: true, inicio: 1000, de: 48 }
    expect(corrido(transporte, 60, 2000)).toBe(96)
    expect(corrido(transporte, 60, 500)).toBe(24)
  })
})

describe('exemplos na conferência', () => {
  it.each(Object.entries(EXEMPLOS))('%s cabe nos limites e não perde nada na conferência', (_nome, criar) => {
    const musica = criar()
    expect(limparMusica(JSON.parse(JSON.stringify(musica)))).toEqual(musica)
  })
})

describe('exemplos', () => {
  it.each(['samba', 'calma', 'pista'] as const)('%s é uma música de uns 2 minutos, feita de partes', (nome) => {
    const musica = EXEMPLOS[nome]()
    const segundos = (musica.compassos * 4 * 60) / musica.bpm
    expect(segundos).toBeGreaterThan(110)
    expect(segundos).toBeLessThan(135)
    expect(musica.secoes.length).toBeGreaterThanOrEqual(6)
    expect([musica.secoes[0]?.em, musica.secoes.at(-1)?.nome]).toEqual([0, 'Final'])
    // Nenhum compasso em silêncio, e um acorde para acabar.
    const tocadas = partitura(musica).todas()
    expect(new Set(tocadas.map(({ i }) => Math.floor(i / COMPASSO))).size).toBe(musica.compassos)
    // O que se repete está escrito uma vez só.
    expect(tocadas.length).toBeGreaterThan(musica.notas.length * 2)
    expect(Math.max(...musica.padroes.map(({ c }) => c))).toBeLessThanOrEqual(8)
  })
  it.each(Object.entries(EXEMPLOS))('%s: os blocos de uma faixa não ficam um em cima do outro', (_nome, criar) => {
    const { padroes, blocos } = criar()
    const ocupados = blocos.flatMap(({ p, em, c }) => {
      const faixa = padroes.find(({ id }) => id === p)?.f
      return Array.from({ length: c }, (_, k) => `${faixa}:${em + k}`)
    })
    expect(new Set(ocupados).size).toBe(ocupados.length)
  })
  it('começar do zero: um bloco vazio de 4 compassos em cada faixa', () => {
    const { faixas, padroes, blocos, notas } = EXEMPLOS.vazia()
    expect(notas).toEqual([])
    expect(padroes.map(({ f, c }) => [f, c])).toEqual(faixas.map(({ id }) => [id, 4]))
    expect(blocos.map(({ p, em, c }) => [p, em, c])).toEqual(padroes.map(({ id }) => [id, 0, 4]))
  })
})

// ─── Arquivos .mid feitos à mão ──────────────────────────────────────────────

const quatroBytes = (valor: number) => [valor >>> 24, (valor >> 16) & 255, (valor >> 8) & 255, valor & 255]
const letras = (texto: string) => [...new TextEncoder().encode(texto)]
function arquivo(trilhas: number[][], divisao = 48) {
  const cabeca = [...letras('MThd'), 0, 0, 0, 6, 0, 1, 0, trilhas.length, divisao >> 8, divisao & 255]
  const pedacos = trilhas.map((t) => Uint8Array.from([...letras('MTrk'), ...quatroBytes(t.length), ...t]))
  return new Uint8Array(Buffer.concat([Uint8Array.from(cabeca), ...pedacos]))
}
const espera = (tiques: number) => [0x80 | ((tiques >> 14) & 127), 0x80 | ((tiques >> 7) & 127), tiques & 127]
const FIM = [0, 0xff, 0x2f, 0]
/** Trilhas com milhares de notas que nunca se repetem, e uma marca por compasso. */
function enorme(trilhas: number, notas: number) {
  const marcas = Array.from({ length: 400 }, (_, k) => [...espera(k ? COMPASSO : 0), 0xff, 6, 2, 65 + (k % 26), 66])
  const cheia = (t: number) =>
    Array.from({ length: notas }, (_, k) => [
      0,
      0x90,
      (k * 7 + t) % 128,
      1 + ((k * k + t) % 127),
      2,
      0x80,
      (k * 7 + t) % 128,
      0,
    ])
  return arquivo([
    [...marcas.flat(), ...FIM],
    ...Array.from({ length: trilhas }, (_, t) => [...cheia(t).flat(), ...FIM]),
  ])
}

describe('.mid', () => {
  it.each(['samba', 'calma', 'pista'] as const)('%s volta soando igual, em blocos e com as seções', (nome) => {
    const musica = EXEMPLOS[nome]()
    const volta = deMidi(paraMidi(musica))
    expect(ouve(volta)).toEqual(ouve(musica))
    expect(volta.faixas.map(({ som }) => som)).toEqual(musica.faixas.map(({ som }) => som))
    expect(volta).toMatchObject({ nome: musica.nome, bpm: musica.bpm, compassos: musica.compassos })
    expect(volta.secoes.map(({ nome, em }) => [nome, em])).toEqual(musica.secoes.map(({ nome, em }) => [nome, em]))
    // Reaproveita: nem perto de uma nota guardada por nota ouvida.
    expect(volta.notas.length).toBeLessThan(ouve(musica).length * 0.7)
    expect(limparMusica(JSON.parse(JSON.stringify(volta)))).toEqual(volta)
    // Outra ida e volta não muda mais nada.
    expect(deMidi(paraMidi(volta))).toEqual(volta)
  })
  it.each(SONS.map(({ id }) => id))('%s volta como o mesmo instrumento, com as mesmas notas', (som) => {
    const notas = ehKit(som) ? PECAS[som].map(({ n }, k) => ({ i: k * 12, n })) : [{ n: 48 }, { i: 24, n: 72 }]
    const musica = musicaDe(1, notas, { faixas: [criarFaixa(som, 'f1')] })
    const volta = deMidi(paraMidi(musica))
    expect(volta.faixas.map(({ som }) => som)).toEqual([som])
    expect(ouve(volta)).toEqual(ouve(musica))
  })
  it('os três kits na mesma música não se misturam', () => {
    const kits = ['eletronica', 'bateria', 'percussao', 'eletronica'] as const
    const musica = musicaDe(1, [], {
      faixas: kits.map((som, k) => criarFaixa(som, `f${k}`)),
      padroes: kits.map((_, k) => ({ id: `p${k}`, f: `f${k}`, nome: '', c: 1 })),
      blocos: kits.map((_, k) => ({ id: `b${k}`, p: `p${k}`, em: 0, c: 1, de: 0 })),
      notas: kits.map((som, k) => ({ id: `n${k}`, p: `p${k}`, i: 0, d: 12, n: som === 'percussao' ? 87 : 36, v: 90 })),
    })
    expect(deMidi(paraMidi(musica)).faixas.map(({ som }) => som)).toEqual([...kits])
  })
  it('instrumento que não temos abre no mais parecido, e nenhum fica de fora', () => {
    const abre = (programa: number, canal = 0, n = 60) =>
      deMidi(arquivo([[0, 0xc0 | canal, programa, 0, 0x90 | canal, n, 90, 48, 0x80 | canal, n, 0, ...FIM]])).faixas[0]
        ?.som
    // Clavinete, celesta, xilofone, guitarra abafada, viola, tuba, sax tenor, oboé, flautim e rabeca.
    expect([7, 8, 13, 28, 41, 58, 66, 68, 72, 110].map((programa) => abre(programa))).toEqual([
      ...(['cravo', 'caixinha', 'marimba', 'guitarra', 'violino', 'metais', 'saxofone', 'clarinete'] as const),
      ...(['flauta', 'violino'] as const),
    ])
    for (let programa = 0; programa < 128; programa++) expect(ehKit(abre(programa) ?? 'bateria')).toBe(false)
    // No canal da bateria, o programa escolhe o kit.
    expect([0, 8, 24, 25].map((kit) => abre(kit, 9, 36))).toEqual(['bateria', 'bateria', 'eletronica', 'eletronica'])
    expect(abre(25, 9, 87)).toBe('percussao')
  })
  it('guarda os compassos vazios do final', () => {
    expect(deMidi(paraMidi(musicaDe(6, [{}]))).compassos).toBe(6)
  })
  it('trecho igual reaproveita o padrão, silêncio não vira bloco, e a seção começa um bloco novo', () => {
    const iguais = [0, 4, 8, 20].map((compasso) => ({ i: compasso * COMPASSO }))
    const musica = musicaDe(24, [...iguais, { i: 13 * COMPASSO, n: 72 }], {
      secoes: [
        { id: 's1', nome: 'Começo', em: 0 },
        { id: 's2', nome: 'Refrão', em: 8 },
      ],
    })
    const volta = deMidi(paraMidi(musica))
    expect(lugares(volta)).toEqual([
      ['p1', 0, 8],
      ['p1', 8, 4],
      ['p2', 12, 4],
      ['p1', 20, 4],
    ])
    expect(volta.notas).toHaveLength(2)
    expect(ouve(volta)).toEqual(ouve(musica))
  })
  it('corta onde a seção começa, mesmo fora da conta de 4 em 4', () => {
    const notas = [0, 1, 2, 3, 4, 5, 6, 7].map((compasso) => ({ i: compasso * COMPASSO, n: 60 + compasso }))
    const volta = deMidi(paraMidi(musicaDe(8, notas, { secoes: [{ id: 's1', nome: 'Verso', em: 2 }] })))
    expect(lugares(volta).map(([, em, c]) => [em, c])).toEqual([
      [0, 2],
      [2, 2],
      [4, 4],
    ])
    expect(volta.secoes.map(({ nome, em }) => [nome, em])).toEqual([['Verso', 2]])
  })
  it('não parte nota no meio: o bloco cresce até ela acabar', () => {
    const musica = musicaDe(12, [{ i: 3 * COMPASSO, d: 2.5 * COMPASSO }, { i: 7 * COMPASSO }, { i: 9 * COMPASSO }])
    const volta = deMidi(paraMidi(musica))
    expect(lugares(volta)).toEqual([
      ['p1', 0, 6],
      ['p2', 6, 2],
      ['p3', 8, 4],
    ])
    expect(ouve(volta)).toEqual(ouve(musica))
  })
  it('nota maior que o maior padrão: acaba no fim dele, e o resto da música continua lá', () => {
    const fim = LIMITES.padrao * COMPASSO
    const bytes = arquivo([
      [
        ...[0, 0x90, 48, 90, ...espera(35 * COMPASSO), 0x90, 60, 90, 12, 0x80, 60, 0],
        ...[...espera(5 * COMPASSO - 12), 0x80, 48, 0, ...FIM],
      ],
    ])
    const volta = deMidi(bytes)
    expect(volta.padroes[0]?.c).toBe(LIMITES.padrao)
    expect(ouve(volta)).toEqual([`0,0,${fim},48,90`, `0,${35 * COMPASSO},12,60,90`])
  })
  it('arquivo enorme fica dentro dos limites, sem travar', () => {
    const inicio = performance.now()
    const volta = deMidi(enorme(30, 20_000))
    expect(performance.now() - inicio).toBeLessThan(5000)
    for (const lista of ['faixas', 'padroes', 'blocos', 'secoes', 'notas'] as const)
      expect(volta[lista].length).toBeLessThanOrEqual(LIMITES[lista])
    expect(volta.faixas).toHaveLength(LIMITES.faixas)
    expect(volta.notas.length).toBeGreaterThan(LIMITES.notas * 0.9)
    expect(volta.secoes).toHaveLength(LIMITES.secoes)
    expect(limparMusica(JSON.parse(JSON.stringify(volta)))).toEqual(volta)
  })
  it('muitas faixas sem nada que se repita: blocos maiores, para a música caber até o fim', () => {
    const faixas = Array.from({ length: 16 }, (_, k) => criarFaixa('piano', `f${k}`))
    const padroes = faixas.map(({ id }, k) => ({ id: `p${k}`, f: id, nome: '', c: 32 }))
    const blocos = padroes.map(({ id }, k) => ({ id: `b${k}`, p: id, em: 0, c: 128, de: 0 }))
    // A nota muda a cada volta do padrão: 4 padrões por faixa, cada um com 32 compassos diferentes.
    const quatro = [0, 1, 2, 3].flatMap((volta) =>
      padroes.map((padrao, k) => ({
        padrao: { ...padrao, id: `v${volta}x${k}` },
        bloco: { ...blocos[k]!, id: `v${volta}x${k}`, p: `v${volta}x${k}`, em: volta * 32, c: 32 },
      })),
    )
    const musica: Musica = {
      ...{ ...DADOS, compassos: 128, faixas, secoes: [] },
      padroes: quatro.map(({ padrao }) => padrao),
      blocos: quatro.map(({ bloco }) => bloco),
      notas: quatro.flatMap(({ padrao }, k) =>
        Array.from({ length: 32 }, (_, c) => ({
          ...{ id: `n${k}x${c}`, p: padrao.id, i: c * COMPASSO, d: 12, n: 30 + c, v: 1 + k },
        })),
      ),
    }
    const volta = deMidi(paraMidi(musica))
    expect(ouve(volta)).toEqual(ouve(musica))
    expect(volta.padroes.length).toBeLessThanOrEqual(LIMITES.padroes)
  })
  it('lê o que outros programas escrevem: status corrente, volume 0 para soltar e outra resolução', () => {
    const trilha = [0, 0xc0, 33, 0, 0x90, 40, 100, 0x83, 0x60, 40, 0, 0, 43, 80, 0x83, 0x60, 43, 0, ...FIM]
    const musica = deMidi(arquivo([trilha], 480))
    expect(musica.faixas[0]?.som).toBe('baixo')
    expect(musica.notas.map(({ i, d, n, v }) => [i, d, n, v])).toEqual([
      [0, 48, 40, 100],
      [48, 48, 43, 80],
    ])
  })
  it('arquivo cortado ou que não é .mid: um erro só, sem travar', () => {
    const inteiro = paraMidi(EXEMPLOS.samba())
    expect(() => deMidi(new Uint8Array())).toThrow(MidiInvalido)
    expect(() => deMidi(new TextEncoder().encode('isto não é uma música, é um texto'))).toThrow(MidiInvalido)
    for (let corte = 14; corte < 400; corte += 7) {
      try {
        deMidi(inteiro.slice(0, corte))
      } catch (erro) {
        expect(erro).toBeInstanceOf(MidiInvalido)
      }
    }
  })
})
