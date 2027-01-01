import { expect, test } from 'bun:test'
import {
  apagar,
  colar,
  combinam,
  copiar,
  criar,
  dividir,
  duplicar,
  duplicarSecao,
  esticar,
  independente,
  inserirCompassos,
  mover,
  nomesDosPadroes,
  novos,
  tamanhoDoPadrao,
  tirarCompassos,
  vazia,
} from '@shared/estudio/arranjo'
import {
  type Bloco,
  COMPASSO,
  criarFaixa,
  DADOS,
  LIMITES,
  type Mudanca,
  mudarMusica,
  type Musica,
  partitura,
} from '@shared/estudio/musica'

const bloco = (id: string, p: string, em: number, c: number, de = 0): Bloco => ({ id, p, em, c, de })
/** O padrão `p1` tem uma nota por compasso: 60, 61, 62, 63. */
const musica = (mais: Partial<Musica> = {}): Musica => ({
  ...DADOS,
  compassos: 16,
  faixas: [criarFaixa('piano', 'f1'), criarFaixa('baixo', 'f2'), criarFaixa('bateria', 'k1')],
  padroes: [
    { id: 'p1', f: 'f1', nome: '', c: 4 },
    { id: 'p2', f: 'f2', nome: '', c: 1 },
    { id: 'p3', f: 'k1', nome: '', c: 1 },
  ],
  blocos: [bloco('a', 'p1', 0, 4), bloco('b', 'p1', 8, 4), bloco('g', 'p2', 0, 8), bloco('k', 'p3', 0, 16)],
  secoes: [],
  notas: [
    ...[0, 1, 2, 3].map((i) => ({ id: `n${i}`, p: 'p1', i: i * COMPASSO, d: 48, n: 60 + i, v: 100 })),
    { id: 'm', p: 'p2', i: 0, d: 48, n: 40, v: 100 },
    { id: 'x', p: 'p3', i: 0, d: 12, n: 36, v: 100 },
  ],
  ...mais,
})

const fazer = (m: Musica, mudanca: Mudanca) => {
  const feita = mudarMusica(m, mudanca)
  if (!feita) throw new Error('recusou')
  return feita.musica
}
const naFaixa = (m: Musica, f: string) => {
  const padroes = new Map(m.padroes.map((padrao) => [padrao.id, padrao]))
  return m.blocos
    .filter(({ p }) => padroes.get(p)?.f === f)
    .toSorted((a, b) => a.em - b.em)
    .map(({ em, c, de }) => [em, c, de])
}
/** A nota que soa em cada compasso da faixa. */
const ouve = (m: Musica, f = 'f1') => {
  const notas = new Map(
    partitura(m)
      .todas()
      .filter((nota) => nota.f === f)
      .map(({ i, n }) => [i / COMPASSO, n]),
  )
  return Array.from({ length: m.compassos }, (_, k) => notas.get(k) ?? 0)
}

test('mover abre espaço: corta o que sobra de fora e tira o que ficou embaixo, só na mesma faixa', () => {
  const antes = musica()
  const depois = fazer(antes, mover(antes, ['a'], { compassos: 6 }))
  expect(naFaixa(depois, 'f1')).toEqual([
    [6, 4, 0],
    [10, 2, 2],
  ])
  expect(ouve(depois).slice(6, 12)).toEqual([60, 61, 62, 63, 62, 63])
  expect(naFaixa(depois, 'f2')).toEqual([[0, 8, 0]])
  expect(naFaixa(fazer(antes, mover(antes, ['a'], { compassos: 8 })), 'f1')).toEqual([[8, 4, 0]])
})

test('cair no meio de um bloco o parte em dois', () => {
  const antes = musica({ blocos: [bloco('a', 'p1', 0, 12), bloco('b', 'p1', 12, 2)] })
  const depois = fazer(antes, mover(antes, ['b'], { compassos: -7 }))
  expect(naFaixa(depois, 'f1')).toEqual([
    [0, 5, 0],
    [5, 2, 0],
    [7, 5, 3],
  ])
  expect(ouve(depois).slice(0, 12)).toEqual([60, 61, 62, 63, 60, 60, 61, 63, 60, 61, 62, 63])
})

test('mover não sai da música pelo começo, e passando do fim ela cresce na mesma mudança', () => {
  const antes = musica()
  expect(naFaixa(fazer(antes, mover(antes, ['b', 'a'], { compassos: -3 })), 'f1')).toEqual(naFaixa(antes, 'f1'))
  const mudanca = mover(antes, ['b'], { compassos: 7 })
  expect(mudanca.compassos).toBe(19)
  expect(naFaixa(fazer(antes, mudanca), 'f1').at(-1)).toEqual([15, 4, 0])
  expect(fazer(antes, mover(antes, ['b'], { compassos: 999 })).compassos).toBe(LIMITES.compassos)
  expect(vazia(mover(antes, ['a'], { compassos: 0 }))).toBe(true)
})

test('em outra faixa o bloco leva uma cópia do padrão, e o original fica como está', () => {
  const antes = musica()
  const depois = fazer(antes, mover(antes, ['a'], { compassos: 0, faixas: 1 }))
  expect(naFaixa(depois, 'f1')).toEqual([[8, 4, 0]])
  expect(naFaixa(depois, 'f2')).toEqual([
    [0, 4, 0],
    [4, 4, 0],
  ])
  expect(ouve(depois, 'f2').slice(0, 8)).toEqual([60, 61, 62, 63, 40, 40, 40, 40])
  const copia = depois.blocos.find(({ id }) => id === 'a')?.p ?? ''
  expect(copia).not.toBe('p1')
  const nota = depois.notas.find(({ p }) => p === copia)
  if (!nota) throw new Error('sem nota')
  expect(ouve(fazer(depois, { notas: { tirar: [nota.id] } }))[8]).toBe(60)
})

test('se todos os blocos do padrão mudam de faixa, é o padrão que muda, sem mandar nota nenhuma', () => {
  const antes = musica()
  const mudanca = mover(antes, ['a', 'b'], { compassos: 0, faixas: 1 })
  expect(mudanca.notas).toBeUndefined()
  const depois = fazer(antes, mudanca)
  expect(depois.padroes.find(({ id }) => id === 'p1')?.f).toBe('f2')
  expect(ouve(depois, 'f2').slice(8, 12)).toEqual([60, 61, 62, 63])
})

test('kit e melódico não se misturam: o bloco anda, mas fica na faixa dele', () => {
  const antes = musica()
  expect(vazia(mover(antes, ['g'], { compassos: 0, faixas: 1 }))).toBe(true)
  expect(naFaixa(fazer(antes, mover(antes, ['g'], { compassos: 2, faixas: 1 })), 'f2')).toEqual([[2, 8, 0]])
  expect(vazia(mover(antes, ['a'], { compassos: 0, faixas: -1 }))).toBe(true)
  const dois = musica({
    faixas: [criarFaixa('bateria', 'k1'), criarFaixa('percussao', 'f1'), criarFaixa('baixo', 'f2')],
  })
  expect(vazia(mover(dois, ['k'], { compassos: 0, faixas: 1 }))).toBe(true)
  expect(combinam('bateria', 'eletronica')).toBe(true)
  expect(combinam('bateria', 'percussao')).toBe(false)
  expect(combinam('piano', 'bateria')).toBe(false)
  expect(combinam('piano', 'almofada')).toBe(true)
})

test('esticar pelo fim repete o padrão; pelo começo, o que já soava fica no lugar', () => {
  const antes = musica()
  const fim = fazer(antes, esticar(antes, 'a', 'fim', 2))
  expect(ouve(fim).slice(0, 8)).toEqual([60, 61, 62, 63, 60, 61, 0, 0])
  const comeco = fazer(antes, esticar(antes, 'b', 'inicio', -2))
  expect(naFaixa(comeco, 'f1')[1]).toEqual([6, 6, 2])
  expect(ouve(comeco).slice(6, 12)).toEqual([62, 63, 60, 61, 62, 63])
  const menor = fazer(antes, esticar(antes, 'b', 'inicio', 3))
  expect(ouve(menor).slice(8, 12)).toEqual([0, 0, 0, 63])
  expect(naFaixa(fazer(antes, esticar(antes, 'a', 'fim', -99)), 'f1')[0]).toEqual([0, 1, 0])
  expect(naFaixa(fazer(antes, esticar(antes, 'b', 'inicio', 99)), 'f1')[1]).toEqual([11, 1, 3])
  expect(esticar(antes, 'b', 'fim', 10).compassos).toBe(22)
})

test('dividir não muda o que se ouve, e onde o ponto não corta ninguém cada um parte ao meio', () => {
  const antes = musica()
  const depois = fazer(antes, dividir(antes, ['a', 'g'], 3))
  expect(naFaixa(depois, 'f1').slice(0, 2)).toEqual([
    [0, 3, 0],
    [3, 1, 3],
  ])
  expect(naFaixa(depois, 'f2')).toHaveLength(2)
  for (const f of ['f1', 'f2', 'k1']) expect(ouve(depois, f)).toEqual(ouve(antes, f))
  expect(naFaixa(fazer(antes, dividir(antes, ['b'], 2)), 'f1').slice(1)).toEqual([
    [8, 2, 0],
    [10, 2, 2],
  ])
  const um = musica({ blocos: [bloco('a', 'p1', 0, 1)] })
  expect(vazia(dividir(um, ['a'], 0))).toBe(true)
})

test('duplicar põe a cópia logo depois, com o mesmo padrão, e abre espaço', () => {
  const antes = musica()
  const mudanca = duplicar(antes, ['a', 'g'])
  const depois = fazer(antes, mudanca)
  expect(naFaixa(depois, 'f2')).toEqual([
    [0, 8, 0],
    [8, 8, 0],
  ])
  expect(naFaixa(depois, 'f1')).toEqual([
    [0, 4, 0],
    [8, 4, 0],
  ])
  expect(depois.padroes).toEqual(antes.padroes)
  expect(novos(antes, mudanca)).toHaveLength(2)
  // O bloco comprido foi partido: a sobra dele também é nova, mas não foi a pessoa que a pôs ali.
  const comprido = musica({ blocos: [bloco('a', 'p1', 0, 16)] })
  const colada = colar(comprido, { ...copiar(comprido, ['a'], 'f1'), c: 2, blocos: [bloco('a', 'p1', 0, 2)] }, 'f1', 5)
  expect(fazer(comprido, colada).blocos).toHaveLength(3)
  expect(novos(comprido, colada)).toHaveLength(1)
  const cheia = musica({ compassos: LIMITES.compassos, blocos: [bloco('a', 'p1', 156, 4)] })
  expect(vazia(duplicar(cheia, ['a']))).toBe(true)
})

test('colar usa o mesmo padrão; se ele já não existe, traz as notas de volta', () => {
  const antes = musica()
  const copia = copiar(antes, ['a', 'g'], 'f1')
  const depois = fazer(antes, colar(antes, copia, 'f1', 20))
  expect(depois.compassos).toBe(28)
  expect(depois.padroes).toEqual(antes.padroes)
  expect(ouve(depois).slice(20, 24)).toEqual([60, 61, 62, 63])
  const sem = fazer(antes, apagar(['a', 'b']))
  expect(sem.padroes.some(({ id }) => id === 'p1')).toBe(false)
  const volta = fazer(sem, colar(sem, copia, 'f1', 4))
  expect(ouve(volta).slice(4, 8)).toEqual([60, 61, 62, 63])
})

test('colar em outra faixa copia o padrão uma vez só, e onde não combina volta para a faixa de origem', () => {
  const antes = musica()
  const copia = copiar(antes, ['a'], 'f1')
  const uma = fazer(antes, colar(antes, copia, 'f2', 8))
  const duas = fazer(uma, colar(uma, copia, 'f2', 12))
  expect(ouve(duas, 'f2').slice(8)).toEqual([60, 61, 62, 63, 60, 61, 62, 63])
  expect(duas.padroes).toHaveLength(4)
  const naBateria = fazer(antes, colar(antes, copia, 'k1', 12))
  expect(ouve(naBateria).slice(12)).toEqual([60, 61, 62, 63])
  expect(naFaixa(naBateria, 'k1')).toEqual([[0, 16, 0]])
})

test('tornar independente: mudar este bloco deixa os outros como estavam', () => {
  const antes = musica()
  const depois = fazer(antes, independente(antes, ['b']))
  expect(ouve(depois)).toEqual(ouve(antes))
  const meu = depois.blocos.find(({ id }) => id === 'b')?.p ?? ''
  expect(meu).not.toBe('p1')
  const mexida = fazer(depois, { notas: { tirar: depois.notas.filter(({ p }) => p === meu).map(({ id }) => id) } })
  expect(ouve(mexida).slice(0, 12)).toEqual([60, 61, 62, 63, 0, 0, 0, 0, 0, 0, 0, 0])
  expect(vazia(independente(antes, ['a', 'b']))).toBe(true)
})

test('criar num lugar vazio: cabe até o próximo bloco, e em cima de um bloco não cria', () => {
  const antes = musica()
  expect(naFaixa(fazer(antes, criar(antes, 'f1', 6)), 'f1')[1]).toEqual([6, 2, 0])
  expect(naFaixa(fazer(antes, criar(antes, 'f1', 14)), 'f1')[2]).toEqual([14, 2, 0])
  const alem = criar(antes, 'f1', 18)
  expect(alem.compassos).toBe(22)
  expect(vazia(criar(antes, 'f1', 9))).toBe(true)
  expect(vazia(criar(antes, 'nada', 0))).toBe(true)
})

test('o bloco que mostra o padrão inteiro cresce com ele, até onde há lugar', () => {
  const antes = musica()
  const depois = fazer(antes, tamanhoDoPadrao(antes, 'a', 8))
  expect(naFaixa(depois, 'f1')[0]).toEqual([0, 8, 0])
  expect(naFaixa(fazer(antes, tamanhoDoPadrao(antes, 'a', 12)), 'f1')[0]).toEqual([0, 8, 0])
  const menor = fazer(antes, tamanhoDoPadrao(antes, 'a', 2))
  expect(ouve(menor).slice(0, 4)).toEqual([60, 61, 60, 61])
  const partido = musica({ blocos: [bloco('a', 'p1', 0, 2, 3)] })
  expect(ouve(fazer(partido, tamanhoDoPadrao(partido, 'a', 2))).slice(0, 2)).toEqual([61, 60])
})

test('inserir e tirar compassos empurra e puxa a música inteira', () => {
  const secoes = [
    { id: 's1', nome: 'Verso', em: 0 },
    { id: 's2', nome: 'Refrão', em: 8 },
  ]
  const antes = musica({ secoes })
  const maior = fazer(antes, inserirCompassos(antes, 2, 4))
  expect(maior.compassos).toBe(20)
  expect(ouve(maior).slice(0, 8)).toEqual([60, 61, 0, 0, 0, 0, 62, 63])
  expect(maior.secoes.map(({ em }) => em)).toEqual([0, 12])
  const igual = fazer(maior, tirarCompassos(maior, 2, 4))
  expect(ouve(igual)).toEqual(ouve(antes))
  expect(igual.secoes).toEqual(secoes)
  // O bloco atravessado, cujas pontas se encontram no mesmo lugar do padrão, continua um só.
  expect(naFaixa(fazer(antes, tirarCompassos(antes, 2, 4)), 'k1')).toEqual([[0, 12, 0]])
  const semRefrao = fazer(antes, tirarCompassos(antes, 8, 8))
  expect(semRefrao.compassos).toBe(8)
  expect(semRefrao.secoes).toEqual([secoes[0] as never])
  // Sobrou parte do refrão: o nome dele fica.
  expect(fazer(antes, tirarCompassos(antes, 7, 3)).secoes.map(({ em }) => em)).toEqual([0, 7])
  expect(vazia(inserirCompassos(antes, 0, LIMITES.compassos))).toBe(true)
  expect(vazia(tirarCompassos(antes, 0, 16))).toBe(true)
})

test('duplicar uma seção repete tudo o que soa nela e empurra o resto', () => {
  const secoes = [
    { id: 's1', nome: 'Verso', em: 2 },
    { id: 's2', nome: 'Refrão', em: 6 },
  ]
  const antes = musica({ secoes })
  const depois = fazer(antes, duplicarSecao(antes, 's1'))
  expect(depois.compassos).toBe(20)
  for (const f of ['f1', 'f2', 'k1']) {
    const som = ouve(antes, f)
    expect(ouve(depois, f)).toEqual([...som.slice(0, 6), ...som.slice(2, 6), ...som.slice(6)])
  }
  expect(depois.secoes.toSorted((a, b) => a.em - b.em).map(({ nome, em }) => [nome, em])).toEqual([
    ['Verso', 2],
    ['Verso', 6],
    ['Refrão', 10],
  ])
})

test('padrão sem nome ganha uma letra, e o novo não repete a de ninguém', () => {
  const antes = musica({
    padroes: [
      { id: 'p1', f: 'f1', nome: 'A', c: 4 },
      { id: 'p4', f: 'f1', nome: '', c: 4 },
      { id: 'p5', f: 'f1', nome: 'Solo', c: 4 },
      { id: 'p2', f: 'f2', nome: '', c: 1 },
      { id: 'p3', f: 'k1', nome: '', c: 1 },
    ],
    blocos: [bloco('a', 'p1', 0, 4), bloco('b', 'p4', 4, 4), bloco('c', 'p5', 8, 4), bloco('d', 'p5', 12, 4)],
  })
  expect([...nomesDosPadroes(antes).values()]).toEqual(['A', 'B', 'Solo', 'A', 'A'])
  const nome = (mudanca: Mudanca) => mudanca.padroes?.por?.[0]?.nome
  expect(nome(criar(antes, 'f1', 20))).toBe('C')
  expect(nome(independente(antes, ['c']))).toBe('Solo 2')
})

test('duzentas mudanças sorteadas: nunca sobra um bloco em cima do outro, e desfazer volta ao mesmo', () => {
  let semente = 7
  const sorte = (ate: number) => {
    semente = (semente * 1103515245 + 12345) % 2147483648
    return Math.floor((semente / 2147483648) * ate)
  }
  let m = musica()
  for (let vez = 0; vez < 200; vez++) {
    const ids = m.blocos.filter(() => sorte(4) === 0).map(({ id }) => id)
    const um = m.blocos[sorte(m.blocos.length)]?.id ?? ''
    const opcoes: (() => Mudanca)[] = [
      () => mover(m, ids, { compassos: sorte(17) - 8, faixas: sorte(3) - 1 }),
      () => esticar(m, um, sorte(2) ? 'fim' : 'inicio', sorte(9) - 4),
      () => dividir(m, ids, sorte(m.compassos)),
      () => duplicar(m, ids.slice(0, 2)),
      () => colar(m, copiar(m, ids, 'f1'), sorte(2) ? 'f2' : 'f1', sorte(m.compassos)),
      () => independente(m, [um]),
      () => criar(m, sorte(2) ? 'f1' : 'f2', sorte(m.compassos)),
      () => tamanhoDoPadrao(m, um, 1 + sorte(6)),
      () => inserirCompassos(m, sorte(m.compassos), 1 + sorte(3)),
      () => tirarCompassos(m, sorte(m.compassos), 1 + sorte(6)),
      () => (sorte(3) ? {} : apagar(ids)),
    ]
    const feita = mudarMusica(m, opcoes[sorte(opcoes.length)]?.() ?? {})
    if (!feita) continue
    for (const { id } of m.faixas) {
      const dela = naFaixa(feita.musica, id) as [number, number, number][]
      dela.forEach(([em], k) => {
        const antes = dela[k - 1]
        if (antes) expect(em).toBeGreaterThanOrEqual(antes[0] + antes[1])
      })
    }
    const desfeita = mudarMusica(feita.musica, feita.volta)?.musica
    for (const { id } of m.faixas) expect(naFaixa(desfeita as Musica, id)).toEqual(naFaixa(m, id))
    m = feita.musica
  }
  expect(m.blocos.length).toBeGreaterThan(0)
})
