import { describe, expect, it } from 'bun:test'
import { COMPASSO, criarFaixa, DADOS, LIMITES, type Musica, mudarMusica, partitura } from '@shared/estudio/musica'
import { pedacos } from '@client/src/estudio/mesa'
import { aceitar, emPartes, esquecer, faltou, mostrar, receber, recomecar, vistaVazia } from '@client/src/estudio/vista'
import { gravarNota, type Passada } from '@client/src/estudio/useSom'

const musica = (mais: Partial<Musica> = {}): Musica => ({
  ...{ ...DADOS, compassos: 16, faixas: [criarFaixa('piano', 'f1'), criarFaixa('baixo', 'f2')] },
  ...{ padroes: [], blocos: [], secoes: [], notas: [], ...mais },
})
const comBloco = (bloco: Partial<Musica['blocos'][number]> = {}, c = 2) =>
  musica({
    padroes: [{ id: 'p1', f: 'f1', nome: '', c }],
    blocos: [{ id: 'b1', p: 'p1', em: 4, c: 2, de: 0, ...bloco }],
  })

/** Toca as notas uma depois da outra, como numa gravação. Lugar e duração em compassos. */
function gravar(antes: Musica, toques: [i: number, d?: number, n?: number][], trecho: Passada['trecho'] = null) {
  const criados = new Set<string>()
  return toques.reduce((atual, [i, d = 1 / 16, n = 60]) => {
    const gravada = gravarNota(atual, 'f1', { i: i * COMPASSO, d: d * COMPASSO, n, v: 100 }, { trecho, criados })
    for (const id of gravada.criados) criados.add(id)
    const feita = mudarMusica(atual, gravada.mudanca)
    if (!feita) throw new Error('recusou')
    // A tela cala a nota que acabou de soar pelo lugar que a conta diz.
    const soam = partitura(feita.musica).todas()
    for (const { id, i } of gravada.soam) expect(soam.some((t) => t.nota === id && t.i === i)).toBe(true)
    return feita.musica
  }, antes)
}
const lugares = ({ blocos }: Musica) => blocos.map(({ em, c }) => [em, c])
const ouve = (m: Musica) =>
  partitura(m)
    .todas()
    .map(({ i, d }) => [i / COMPASSO, d / COMPASSO])
const um = 1 / 16

describe('gravar num bloco que já existe', () => {
  it('a nota vai para o lugar certo do padrão: bloco simples, repetido, cortado e partindo do meio', () => {
    const casos: [Partial<Musica['blocos'][number]>, number, number][] = [
      [{}, 5.25, 1.25],
      [{ c: 8 }, 9.25, 1.25],
      [{ c: 1 }, 4.25, 0.25],
      [{ c: 3, de: 1 }, 4.25, 1.25],
      [{ c: 3, de: 1 }, 5.25, 0.25],
    ]
    for (const [bloco, toque, dentro] of casos) {
      const depois = gravar(comBloco(bloco), [[toque]])
      expect(depois.blocos).toHaveLength(1)
      expect(depois.notas.map(({ p, i }) => [p, i / COMPASSO])).toEqual([['p1', dentro]])
    }
  })
  it('a mesma nota no mesmo ponto toma o lugar da que estava: repetição não empilha', () => {
    const depois = gravar(comBloco({ c: 8 }), [[4], [6, 1 / 8], [8, 1 / 4], [8, 1 / 4, 64]])
    expect(depois.notas.map(({ n, d }) => [n, d / COMPASSO])).toEqual([
      [60, 1 / 4],
      [64, 1 / 4],
    ])
  })
  it('não mexe no bloco de outra faixa', () => {
    const outra = musica({
      padroes: [{ id: 'p2', f: 'f2', nome: '', c: 2 }],
      blocos: [{ id: 'b2', p: 'p2', em: 0, c: 2, de: 0 }],
    })
    const depois = gravar(outra, [[0]])
    expect(depois.padroes.map(({ f }) => f)).toEqual(['f2', 'f1'])
    expect(depois.notas[0]?.p).not.toBe('p2')
  })
})

describe('gravar onde não há bloco', () => {
  it('cria padrão e bloco, que crescem com a passada', () => {
    const depois = gravar(musica(), [[2.5], [2.75], [3], [5.5]])
    expect(lugares(depois)).toEqual([[2, 4]])
    expect(depois.padroes.map(({ f, c }) => [f, c])).toEqual([['f1', 4]])
    expect(ouve(depois)).toEqual([
      [2.5, um],
      [2.75, um],
      [3, um],
      [5.5, um],
    ])
  })
  it('a nota comprida faz o bloco crescer até ela acabar', () => {
    const depois = gravar(musica(), [[2.5], [2.75, 2]])
    expect(lugares(depois)).toEqual([[2, 3]])
    expect(ouve(depois).at(-1)).toEqual([2.75, 2])
  })
  it('o tamanho máximo de um padrão abre outro', () => {
    const depois = gravar(musica({ compassos: 80 }), [[0], [LIMITES.padrao - 1], [LIMITES.padrao], [70]])
    expect(lugares(depois)).toEqual([
      [0, LIMITES.padrao],
      [LIMITES.padrao, 1],
      [70, 1],
    ])
  })
  it('repetindo um trecho, o bloco nasce do tamanho dele, e as voltas caem nele', () => {
    const trecho = { de: 2 * COMPASSO, ate: 6 * COMPASSO }
    const depois = gravar(musica(), [[4.5], [2.25], [5]], trecho)
    expect(lugares(depois)).toEqual([[2, 4]])
    expect(ouve(depois).map(([i]) => i)).toEqual([2.25, 4.5, 5])
  })
  it('o que se criou em outra passada não cresce', () => {
    expect(lugares(gravar(gravar(musica(), [[0]]), [[1]]))).toEqual([
      [0, 1],
      [1, 1],
    ])
  })
  it('o bloco que nasce não passa por cima do vizinho', () => {
    const depois = gravar(comBloco(), [[3.5], [4.5], [6.5]])
    expect(lugares(depois)).toEqual([
      [4, 2],
      [3, 1],
      [6, 1],
    ])
    const trecho = { de: 0, ate: 16 * COMPASSO }
    expect(lugares(gravar(comBloco(), [[1], [7]], trecho))).toEqual([
      [4, 2],
      [0, 4],
      [6, 10],
    ])
  })
})

describe('passar do fim do bloco', () => {
  it('a nota presa continua no seguinte, ou num novo', () => {
    const sozinho = gravar(comBloco(), [[5.5, 1]])
    expect(lugares(sozinho)).toEqual([
      [4, 2],
      [6, 1],
    ])
    expect(ouve(sozinho)).toEqual([
      [5.5, 0.5],
      [6, 0.5],
    ])
    const doisBlocos = comBloco()
    doisBlocos.padroes.push({ id: 'p9', f: 'f1', nome: '', c: 1 })
    doisBlocos.blocos.push({ id: 'b9', p: 'p9', em: 6, c: 1, de: 0 })
    const seguinte = gravar(doisBlocos, [[5.5, 1]])
    expect(seguinte.blocos).toHaveLength(2)
    expect(seguinte.notas.map(({ p, i, d }) => [p, i / COMPASSO, d / COMPASSO])).toEqual([
      ['p1', 1.5, 0.5],
      ['p9', 0, 0.5],
    ])
  })
  it('sobra de menos de um tempo é dedo que demorou a sair: a nota acaba com o bloco', () => {
    const depois = gravar(comBloco(), [[5.5, 0.625]])
    expect(lugares(depois)).toEqual([[4, 2]])
    expect(ouve(depois)).toEqual([[5.5, 0.5]])
  })
  it('no fim do padrão que se repete a nota acaba, sem cair por cima do começo dele', () => {
    expect(ouve(gravar(comBloco({ c: 4 }), [[5.5, 1]]))).toEqual([
      [5.5, 0.5],
      [7.5, 0.5],
    ])
  })
  it('nada nasce depois do fim do trecho ou da música', () => {
    expect(lugares(gravar(comBloco(), [[5.5, 1]], { de: 4 * COMPASSO, ate: 6 * COMPASSO }))).toEqual([[4, 2]])
    expect(lugares(gravar(comBloco({ em: 14 }), [[15.5, 0.5]]))).toEqual([[14, 2]])
  })
})

describe('mandar em partes', () => {
  const notas = (quantas: number, de = 0) =>
    Array.from({ length: quantas }, (_, k) => ({ id: `n${de + k}`, p: 'p9', i: k % 100, d: 1, n: 60, v: 100 }))
  it('padrões e blocos no primeiro envio, no máximo `porVez` notas em cada um', () => {
    const mudanca = {
      padroes: { por: [{ id: 'p9', f: 'f1', nome: '', c: 1 }] },
      blocos: { por: [{ id: 'b9', p: 'p9', em: 0, c: 1, de: 0 }] },
      notas: { por: notas(1500) },
    }
    const partes = emPartes(mudanca)
    expect(partes.map((parte) => parte.notas?.por?.length)).toEqual([600, 600, 300])
    expect(partes.map((parte) => [parte.padroes?.por?.length, parte.blocos?.por?.length])).toEqual([
      [1, 1],
      [undefined, undefined],
      [undefined, undefined],
    ])
    const juntas = partes.reduce((m, parte) => mudarMusica(m, parte)!.musica, musica())
    expect(juntas).toEqual(mudarMusica(musica(), mudanca)!.musica)
  })
  it('com a música cheia, trocar todas as notas não passa do limite no meio', () => {
    const cheia = comBloco()
    cheia.notas = notas(LIMITES.notas).map((nota) => ({ ...nota, p: 'p1' }))
    const troca = {
      notas: {
        por: notas(LIMITES.notas, 90_000).map((nota) => ({ ...nota, p: 'p1' })),
        tirar: cheia.notas.map(({ id }) => id),
      },
    }
    const depois = emPartes(troca).reduce((m, parte) => mudarMusica(m, parte)!.musica, cheia)
    expect(depois.notas.map(({ id }) => id)).toEqual(troca.notas.por.map(({ id }) => id))
  })
  it('mudança sem notas vai num envio só', () => {
    expect(emPartes({ compassos: 4 })).toEqual([{ compassos: 4 }])
  })
})

describe('a música desta tela e as novidades do servidor', () => {
  const nota = (id: string, n = 60) => ({ id, p: 'p1', i: 0, d: 12, n, v: 100 })
  const poe = (v: number, id: string, n?: number) => ({ v, mudanca: { notas: { por: [nota(id, n)] } } })
  const mudar =
    (id: string, n?: number) =>
    (m: Musica): Musica =>
      mudarMusica(m, { notas: { por: [nota(id, n)] } })!.musica
  const inicio = recomecar(vistaVazia(), { v: 5, musica: comBloco() })
  const ids = ({ mostrada }: ReturnType<typeof vistaVazia>) => mostrada.notas.map(({ id, n }) => `${id}${n}`)

  it('a novidade que chega antes da música espera por ela, e a que já está nela não conta de novo', () => {
    const cedo = [poe(7, 'b'), poe(5, 'x'), poe(6, 'a')].reduce(receber, vistaVazia())
    expect([cedo.v, ids(cedo), faltou(cedo)]).toEqual([-1, [], false])
    const pronta = recomecar(cedo, { v: 5, musica: comBloco() })
    expect([pronta.v, ids(pronta), faltou(pronta)]).toEqual([7, ['a60', 'b60'], false])
  })
  it('faltando uma, nada depois dela entra até a música inteira chegar', () => {
    const furada = receber(receber(inicio, poe(7, 'b')), poe(8, 'c'))
    expect([furada.v, ids(furada), faltou(furada)]).toEqual([5, [], true])
    const musica = mudar('b')(mudar('a')(comBloco()))
    const inteira = recomecar(furada, { v: 7, musica })
    expect([inteira.v, ids(inteira), faltou(inteira)]).toEqual([8, ['a60', 'b60', 'c60'], false])
    expect(ids(receber(furada, poe(6, 'a')))).toEqual(['a60', 'b60', 'c60'])
  })
  it('a música trocada inteira não precisa das que faltaram', () => {
    const outra = receber(receber(receber(inicio, poe(7, 'b')), { v: 9, musica: comBloco() }), poe(10, 'd'))
    expect([outra.v, ids(outra), faltou(outra)]).toEqual([10, ['d60'], false])
  })
  it('a música pedida que chega atrasada não volta no tempo', () => {
    const adiante = receber(inicio, poe(6, 'a'))
    expect(recomecar(adiante, { v: 5, musica: comBloco() })).toBe(adiante)
  })
  it('a mudança daqui aparece na hora e só sai quando a novidade dela chega', () => {
    const minha = mostrar(inicio, 1, mudar('a'))
    expect(ids(minha)).toEqual(['a60'])
    const aceita = aceitar(minha, 1, 7)
    expect(ids(aceita)).toEqual(['a60'])
    const deOutra = receber(aceita, poe(6, 'z'))
    expect([ids(deOutra), deOutra.pendentes.length]).toEqual([['z60', 'a60'], 1])
    const chegou = receber(deOutra, poe(7, 'a'))
    expect([ids(chegou), chegou.pendentes.length]).toEqual([['z60', 'a60'], 0])
    // E a novidade pode vir antes da resposta.
    expect(aceitar(receber(minha, poe(6, 'a')), 1, 6).pendentes).toEqual([])
  })
  it('duas mudanças na mesma nota: a resposta da primeira não apaga a segunda', () => {
    const duas = mostrar(mostrar(inicio, 1, mudar('a', 60)), 2, mudar('a', 64))
    const depois = receber(aceitar(duas, 1, 6), poe(6, 'a', 60))
    expect([ids(depois), depois.pendentes.length]).toEqual([['a64'], 1])
  })
  it('recusada, a tela volta ao que o servidor tem, sem perder a que veio depois', () => {
    const duas = mostrar(mostrar(inicio, 1, mudar('a')), 2, mudar('b'))
    expect(ids(esquecer(duas, 1))).toEqual(['b60'])
    expect(esquecer(esquecer(duas, 1), 2).mostrada).toBe(inicio.servidor)
  })
  it('nada é recalculado enquanto o servidor não conta nada', () => {
    let contas = 0
    const contada = (m: Musica) => {
      contas++
      return mudar('a')(m)
    }
    const uma = mostrar(inicio, 1, contada)
    aceitar(mostrar(uma, 2, mudar('b')), 2, 9)
    expect(contas).toBe(1)
  })
})

describe('a música em pedaços, para o .wav', () => {
  const TAXA = 44_100
  const longa = (bpm: number, compassos: number, mais: Partial<Musica> = {}) =>
    musica({
      ...{ bpm, compassos, padroes: [{ id: 'p1', f: 'f1', nome: '', c: 1 }] },
      blocos: [{ id: 'b1', p: 'p1', em: 0, c: compassos, de: 0 }],
      notas: [0, 48, 96, 144].map((i) => ({ id: `n${i}`, p: 'p1', i, d: 24, n: 60, v: 100 })),
      ...mais,
    })
  it('cobrem a música sem buraco, cada emenda é dos dois vizinhos, e cada um sabe o que soava antes', () => {
    for (const [bpm, compassos] of [
      [50, 160],
      [120, 160],
      [137, 31],
      [200, 1],
      [96, 11],
    ] as const) {
      const partes = pedacos(longa(bpm, compassos))
      expect(partes[0]).toMatchObject({ de: 0, parte: 0 })
      expect(partes.at(-1)!.ate / TAXA).toBeCloseTo((compassos * 4 * 60) / bpm + 2.5, 3)
      partes.slice(1).forEach(({ de, ate, parte }, k) => {
        expect(partes[k]!.ate - de).toBe(0.05 * TAXA)
        expect(ate - de).toBeGreaterThan(0.05 * TAXA)
        expect([parte % 128, Number.isInteger(ate), de / TAXA - parte / TAXA > 2.5]).toEqual([0, true, true])
      })
      const tocadas = new Set(partes.flatMap(({ notas }) => notas.map(({ nota, t }) => `${nota} ${t}`)))
      expect(tocadas.size).toBe(compassos * 4)
      for (const { ate, parte, notas } of partes)
        expect(notas.every(({ t }) => t >= parte / TAXA && t < ate / TAXA)).toBe(true)
    }
  })
  it('a nota que atravessa pedaços toca inteira em cada um deles', () => {
    const presa = longa(60, 32, {
      padroes: [{ id: 'p1', f: 'f1', nome: '', c: 32 }],
      notas: [{ id: 'a', p: 'p1', i: 48, d: 30 * COMPASSO, n: 60, v: 100 }],
    })
    const partes = pedacos(presa)
    expect(partes.length).toBe(5)
    expect(partes.slice(0, 4).every(({ parte, notas }) => parte <= TAXA && notas.length === 1)).toBe(true)
  })
  it('faixa muda não entra', () => {
    const muda = { ...longa(120, 8), faixas: [criarFaixa('piano', 'f1', 1, { mudo: true })] }
    expect(pedacos(muda).flatMap(({ notas }) => notas)).toEqual([])
  })
})
