import { afterEach, expect, it } from 'bun:test'
import { testLive, until } from '@fluxstack/live-client/testing'
import { LiveEstudio } from '@server/live/LiveEstudio'
import { EstudioRoom, type Pessoa } from '@server/live/rooms/EstudioRoom'
import { COMPASSO, LIMITES, type Mudanca, type Musica } from '@shared/estudio/musica'
import { aplicarNovidade, type Novidade, type Retrato } from '@shared/estudio/novidade'

const abrir = () => testLive({ components: [LiveEstudio], rooms: [EstudioRoom] })
let app: Awaited<ReturnType<typeof abrir>>
afterEach(() => app.close())

let vez = 0
const novoCodigo = () => `sala${String(vez++).padStart(8, '0')}`

/** A pessoa e a música como a tela dela a monta: o retrato da entrada e as novidades que vieram depois dele. */
async function entrar(codigo: string, nome = 'Ana') {
  const pessoa = await (await app.connect()).mount(LiveEstudio)
  const { v, musica } = await pessoa.call<Retrato>('entrar', { codigo, nome, cor: 2 })
  const novidades = () => pessoa.events.filter(({ event }) => event === 'novidade').map(({ data }) => data as Novidade)
  return Object.defineProperty(Object.assign(pessoa, { novidades }), 'musica', {
    get(): Musica {
      const depois = novidades().filter((novidade) => novidade.v > v)
      expect(depois.map((novidade) => novidade.v)).toEqual(depois.map((_, k) => v + 1 + k))
      return depois.reduce(aplicarNovidade, musica)
    },
  }) as typeof pessoa & { novidades: typeof novidades; readonly musica: Musica }
}
const nota = (id: string, mais = {}) => ({ id, p: 'p1', i: 0, d: 12, n: 36, v: 100, ...mais })
const bloco = (id: string, mais = {}) => ({ id, p: 'p1', em: 0, c: 4, de: 0, ...mais })
type Pessoas = Awaited<ReturnType<typeof entrar>>
const editar = (quem: Pessoas, mudanca: Mudanca) => quem.call('editar', mudanca)
/** A sala com "Começar do zero": três faixas (f1 a f3), cada uma com o bloco vazio dela (b1 a b3, padrões p1 a p3). */
async function doZero() {
  const ana = await entrar(novoCodigo())
  await ana.call('exemplo', { nome: 'vazia' })
  return ana
}

it('o que uma pessoa muda chega à outra, e quem entra depois recebe tudo', async () => {
  app = await abrir()
  const codigo = novoCodigo()
  const ana = await entrar(codigo)
  const bia = await entrar(codigo, 'Bia')
  await ana.call('exemplo', { nome: 'vazia' })
  await editar(ana, { notas: { por: [nota('a'), nota('b', { i: 48 })] } })
  await until(() => bia.musica.notas.length === 2)
  await editar(bia, { notas: { por: [nota('a', { n: 38 })], tirar: ['b'] } })
  await until(() => ana.musica.notas.length === 1 && ana.musica.notas[0]?.n === 38)
  const caio = await entrar(codigo, 'Caio')
  expect(caio.musica.notas).toEqual([nota('a', { n: 38 })])
  expect(caio.musica.blocos).toEqual(ana.musica.blocos)
  expect(caio.musica.padroes).toHaveLength(3)
  await until(() => ana.room<EstudioRoom>(`estudio:${codigo}`).presence.length === 3)
  expect(
    ana
      .room<EstudioRoom>(`estudio:${codigo}`)
      .presence.map((pessoa: Partial<Pessoa>) => pessoa.nome)
      .sort(),
  ).toEqual(['Ana', 'Bia', 'Caio'])
})

it('duas pessoas mudam blocos ao mesmo tempo, e as duas ficam com a mesma música', async () => {
  app = await abrir()
  const ana = await doZero()
  const bia = await entrar(ana.state.codigo, 'Bia')
  await editar(ana, { compassos: 16 })
  const novo = { id: 'pn', f: 'f2', nome: 'Refrão', c: 2 }
  await Promise.all([
    editar(ana, { blocos: { por: [bloco('b1', { em: 8 })] } }),
    editar(bia, {
      padroes: { por: [novo] },
      blocos: { por: [bloco('bn', { p: 'pn', em: 4, c: 8 })] },
      notas: { por: [nota('x', { p: 'pn', i: COMPASSO })] },
    }),
    editar(ana, { secoes: { por: [{ id: 's1', nome: 'Refrão', em: 4 }] } }),
    // As duas no mesmo bloco: vale a que chegar por último, igual para as duas.
    editar(ana, { blocos: { por: [bloco('b3', { p: 'p3', em: 1 })] } }),
    editar(bia, { blocos: { por: [bloco('b3', { p: 'p3', em: 6 })] } }),
  ])
  await app.settle()
  for (const lista of ['padroes', 'blocos', 'secoes', 'notas'] as const)
    expect(bia.musica[lista]).toEqual(ana.musica[lista] as never)
  expect(ana.musica.blocos.find(({ id }) => id === 'b1')?.em).toBe(8)
  expect(ana.musica.blocos.find(({ id }) => id === 'bn')).toEqual(bloco('bn', { p: 'pn', em: 4, c: 8 }))
  expect(ana.musica.secoes).toEqual([{ id: 's1', nome: 'Refrão', em: 4 }])
  expect(ana.musica.notas).toEqual([nota('x', { p: 'pn', i: COMPASSO })])
})

it('uma pessoa tira o bloco em que a outra escreve: a nota atrasada não entra, e a sala segue', async () => {
  app = await abrir()
  const ana = await doZero()
  const bia = await entrar(ana.state.codigo, 'Bia')
  await editar(ana, { blocos: { tirar: ['b1'] } })
  await editar(bia, { notas: { por: [nota('tarde')] } })
  await app.settle()
  expect(bia.musica.padroes.map(({ id }) => id)).toEqual(['p2', 'p3'])
  expect(bia.musica.notas).toEqual([])
})

it('só viaja o que mudou, e o que não mudou nada não viaja', async () => {
  app = await abrir()
  const ana = await entrar(novoCodigo())
  const bia = await entrar(ana.state.codigo, 'Bia')
  const [primeiro] = ana.musica.blocos
  const [umaNota] = ana.musica.notas
  if (!primeiro || !umaNota) throw new Error('exemplo vazio')
  const movido = { ...primeiro, em: primeiro.em + 1 }
  const v = await ana.call<number>('editar', { blocos: { por: [movido] } })
  await editar(ana, { notas: { por: [{ ...umaNota, n: 41 }] } })
  await ana.call('mudarFaixa', { id: 'f1', volume: 0.5 })
  await app.settle()
  const novidades = [
    { v, mudanca: { blocos: { por: [movido], tirar: [] } } },
    { v: v + 1, mudanca: { notas: { por: [{ ...umaNota, n: 41 }], tirar: [] } } },
    { v: v + 2, faixas: { por: [expect.objectContaining({ id: 'f1', volume: 0.5 })], tirar: [] }, mudanca: {} },
  ]
  expect(bia.novidades()).toEqual(novidades)
  const estados: unknown[] = []
  bia.onStateChange((estado) => estados.push(estado))
  expect(await ana.call<number>('editar', {})).toBe(v + 2)
  await editar(ana, { notas: { tirar: ['nenhuma'] } })
  await ana.call('ajustar', { bpm: ana.state.estudio?.bpm })
  await app.settle()
  expect(bia.novidades()).toHaveLength(3)
  expect(estados).toEqual([])
})

it('uma sala cheia de gente e de notas não pesa: cada edição custa uma vez, e não uma por pessoa', async () => {
  app = await abrir()
  const ana = await doZero()
  for (let k = 0; k < 10; k++)
    await editar(ana, {
      notas: { por: Array.from({ length: 600 }, (_, j) => nota(`n${k}x${j}`, { i: j % 192, n: 20 + k })) },
    })
  await ana.call('ajustar', { nome: 'Cheia' })
  for (let k = 0; k < 11; k++) await entrar(ana.state.codigo)
  await app.settle()
  const comeco = performance.now()
  for (let k = 0; k < 20; k++) await editar(ana, { notas: { por: [nota('n1x1', { n: 40 + k })] } })
  const cada = (performance.now() - comeco) / 20
  expect(cada).toBeLessThan(25)
})

it('o navegador não conta novidade: só o servidor', async () => {
  app = await abrir()
  const ana = await doZero()
  const bia = await entrar(ana.state.codigo, 'Bia')
  const antes = bia.novidades().length
  ana.room<EstudioRoom>(`estudio:${ana.state.codigo}`).emit('novidade', { v: 99, musica: bia.musica })
  await app.settle()
  expect(bia.novidades()).toHaveLength(antes)
})

it('pedir a música inteira sem parar é recusado', async () => {
  app = await abrir()
  const ana = await entrar(novoCodigo())
  const pedidos = await Promise.allSettled(Array.from({ length: 20 }, () => ana.call('tudo', {})))
  expect(pedidos.filter(({ status }) => status === 'fulfilled').length).toBeLessThan(8)
  await Bun.sleep(700)
  expect((await ana.call<Retrato>('tudo', {})).musica).toEqual(ana.musica)
})

it('faixa nova vem sem bloco, e a que sai leva os padrões, os blocos e as notas dela', async () => {
  app = await abrir()
  const ana = await doZero()
  const id = await ana.call<string>('novaFaixa', { som: 'flauta' })
  expect(ana.musica.faixas.at(-1)).toMatchObject({ id, som: 'flauta' })
  expect([ana.musica.padroes.length, ana.musica.blocos.length]).toEqual([3, 3])
  await editar(ana, { notas: { por: [nota('a'), nota('b', { p: 'p2' })] } })
  await ana.call('tirarFaixa', { id: 'f1' })
  expect(ana.musica.padroes.map(({ f }) => f)).toEqual(['f2', 'f3'])
  expect(ana.musica.blocos.map(({ p }) => p)).toEqual(['p2', 'p3'])
  expect(ana.musica.notas.map(({ id: nome }) => nome)).toEqual(['b'])
})

it('uma sala não vê a outra, e trocar de sala sai da anterior', async () => {
  app = await abrir()
  const [uma, outra] = [novoCodigo(), novoCodigo()]
  const ana = await entrar(uma)
  const bia = await entrar(outra)
  await ana.call('ajustar', { bpm: 77 })
  expect(ana.state.estudio?.bpm).toBe(77)
  expect(bia.state.estudio?.bpm).toBe(98)
  await ana.call('entrar', { codigo: outra, nome: 'Ana', cor: 1 })
  await bia.call('ajustar', { bpm: 140 })
  await ana.waitFor(({ estudio }) => estudio?.bpm === 140)
})

it('a sala vazia guarda a música', async () => {
  app = await abrir()
  const codigo = novoCodigo()
  const ana = await entrar(codigo)
  await ana.call('ajustar', { nome: 'Guardada' })
  await ana.call('tocar', { de: 0 })
  await ana.unmount()
  const bia = await entrar(codigo)
  expect(bia.state.estudio).toMatchObject({ nome: 'Guardada', intacta: false, transporte: { tocando: false } })
})

it('a cópia do navegador só volta para uma sala em que ninguém mexeu', async () => {
  app = await abrir()
  const ana = await entrar(novoCodigo())
  const copia = {
    nome: 'Da cópia',
    compassos: 2,
    faixas: [{ id: 'f1', som: 'bateria' }],
    notas: [{ ...nota('a'), f: 'f1' }],
  }
  await ana.call('abrir', { musica: copia, seIntacta: true })
  expect(ana.state.estudio?.nome).toBe('Da cópia')
  await ana.call('abrir', { musica: { ...copia, nome: 'Outra' }, seIntacta: true })
  expect(ana.state.estudio?.nome).toBe('Da cópia')
})

it('o servidor recusa o que não cabe', async () => {
  app = await abrir()
  const fora = await (await app.connect()).mount(LiveEstudio)
  await expect(editar(fora, { notas: { por: [nota('a')] } })).rejects.toThrow('Entre numa sala')
  await expect(fora.call('entrar', { codigo: '../outra', nome: 'x', cor: 1 })).rejects.toThrow('não é de uma sala')
  await expect(fora.set('notas', [])).rejects.toThrow()

  const ana = await entrar(novoCodigo())
  await ana.call('exemplo', { nome: 'vazia' })
  await ana.call('editar', {
    notas: { por: [nota('a', { p: 'nenhum' }), nota('b', { i: 99 * COMPASSO }), null, 'x', nota('c', { n: 1e9 })] },
  })
  expect(ana.musica.notas).toEqual([nota('c', { n: 127 })])
  await expect(ana.call('abrir', { musica: { faixas: 'não' } })).rejects.toThrow()
  for (let i = ana.musica.faixas.length; i < LIMITES.faixas; i++) await ana.call('novaFaixa', { som: 'piano' })
  await expect(ana.call('novaFaixa', { som: 'piano' })).rejects.toThrow(`${LIMITES.faixas} faixas`)
  await expect(ana.call('novaFaixa', { som: 'constructor' })).rejects.toThrow()
  const nomes = ana.musica.faixas.length
  await ana.call('exemplo', { nome: 'constructor' })
  expect(ana.musica.faixas).toHaveLength(nomes)
})

it('mudança malformada não derruba a sala nem estraga a música', async () => {
  app = await abrir()
  const ana = await doZero()
  await editar(ana, { notas: { por: [nota('a')] } })
  const musica = () => JSON.stringify([ana.musica.padroes, ana.musica.blocos, ana.musica.secoes, ana.musica.notas])
  const antes = musica()
  const ruins: unknown[] = [
    ...['texto', 7, [], [1, 2], { por: [nota('b')] }, { notas: 'x', blocos: 3, padroes: null, secoes: [] }],
    ...[{ notas: { por: { length: 9e9 } } }, { blocos: { tirar: { 0: 'b1' } } }, { compassos: 'dez' }],
    {
      padroes: {
        por: [{ id: 'q', f: '__proto__', c: 1 }, { id: '<b>', f: 'f1', c: 1 }, [], { id: 'solto', f: 'f1', c: 1 }],
      },
    },
    {
      blocos: { por: [bloco('z', { em: -1 }), bloco('z', { em: 4 }), bloco('z', { em: null }), bloco('z', { p: {} })] },
    },
    {
      secoes: {
        por: [
          { id: 's', nome: 'x', em: 99 },
          { id: '', nome: 'x', em: 0 },
        ],
      },
    },
    { compassos: Number.NaN, notas: { tirar: [null, {}, 7] } },
  ]
  for (const ruim of ruins) {
    await ana.call('editar', ruim)
    expect(musica()).toBe(antes)
  }
  await editar(ana, {
    blocos: { por: [bloco('b1', { c: 1e9, de: 77 })] },
    secoes: { por: [{ id: 's', nome: 7, em: 0 } as never] },
  })
  expect(ana.musica.blocos[0]).toEqual(bloco('b1', { c: 4, de: 3 }))
  expect(ana.musica.secoes).toEqual([{ id: 's', nome: '', em: 0 }])
})

it('passou do limite: a mudança inteira é recusada', async () => {
  app = await abrir()
  const ana = await doZero()
  const notas = (quantas: number, mais = {}) => Array.from({ length: quantas }, (_, k) => nota(`n${k}`, mais))
  await expect(editar(ana, { notas: { por: notas(LIMITES.porVez + 1) } })).rejects.toThrow('limite')
  const secoes = Array.from({ length: LIMITES.secoes + 1 }, (_, k) => ({ id: `s${k}`, nome: '', em: 0 }))
  await expect(editar(ana, { secoes: { por: secoes }, notas: { por: [nota('a')] } })).rejects.toThrow('limite')
  expect(ana.musica.notas).toEqual([])

  // Poucas notas, empilhadas em centenas de blocos do tamanho da música, soariam milhões de vezes.
  await editar(ana, { compassos: LIMITES.compassos, notas: { por: notas(LIMITES.porVez) } })
  const pilha = Array.from({ length: 700 }, (_, k) => bloco(`x${k}`, { c: LIMITES.compassos }))
  await expect(editar(ana, { blocos: { por: pilha } })).rejects.toThrow('limite')
  expect(ana.musica.blocos).toHaveLength(3)
  const musica = { ...ana.musica, blocos: pilha }
  await Bun.sleep(1600)
  await expect(ana.call('abrir', { musica })).rejects.toThrow('notas demais')
  expect(ana.musica.blocos).toHaveLength(3)
})

it('encurtar a música corta blocos, seções e trecho, e tira o que ficou de fora', async () => {
  app = await abrir()
  const ana = await doZero()
  await editar(ana, {
    compassos: 8,
    blocos: { por: [bloco('b1', { em: 2, c: 6 }), bloco('b2', { p: 'p2', em: 6, c: 2 })] },
    secoes: {
      por: [
        { id: 's1', nome: 'Começo', em: 0 },
        { id: 's2', nome: 'Final', em: 6 },
      ],
    },
    notas: { por: [nota('a'), nota('b', { p: 'p2' })] },
  })
  await ana.call('repetir', { trecho: { de: COMPASSO, ate: COMPASSO * 6 } })
  await ana.call('ajustar', { compassos: 4 })
  expect(ana.musica.blocos.map(({ id, c }) => [id, c])).toEqual([
    ['b1', 2],
    ['b3', 4],
  ])
  expect(ana.musica.secoes.map(({ id }) => id)).toEqual(['s1'])
  expect(ana.musica.notas).toEqual([nota('a')])
  expect(ana.state.estudio?.trecho).toEqual({ de: COMPASSO, ate: COMPASSO * 4 })
  await editar(ana, { compassos: 1 })
  expect(ana.state.estudio?.compassos).toBe(1)
  expect(ana.state.estudio?.trecho).toBeFalsy()
})

it('mudar o tamanho tocando não faz a música pular, e o ponto volta se ficou de fora', async () => {
  app = await abrir()
  const ana = await doZero()
  const { bpm } = ana.state.estudio!
  const porMs = (bpm * 48) / 60_000
  // Quase no fim: em meio segundo a música dá a volta.
  await ana.call('tocar', { de: 4 * COMPASSO - 20 })
  await Bun.sleep(600)
  await editar(ana, { compassos: 16 })
  const { transporte } = ana.state.estudio!
  const passou = (Date.now() - transporte.inicio) * porMs
  expect(transporte.de + passou).toBeLessThan(COMPASSO / 2)
  await ana.call('tocar', { de: 10 * COMPASSO })
  await ana.call('ajustar', { compassos: 8 })
  expect(ana.state.estudio?.transporte).toMatchObject({ tocando: true, de: 0 })
  await ana.call('parar')
})

it('mudar o BPM tocando não faz a música pular', async () => {
  app = await abrir()
  const ana = await entrar(novoCodigo())
  await ana.call('tocar', { de: COMPASSO })
  await Bun.sleep(300)
  const { transporte, bpm } = ana.state.estudio!
  await ana.call('ajustar', { bpm: 196 })
  const depois = ana.state.estudio!.transporte
  const passou = (depois.inicio - transporte.inicio) / (60_000 / bpm / 48)
  expect(Math.abs(depois.de - (COMPASSO + passou))).toBeLessThan(2)
  expect(depois.tocando).toBe(true)
})

it('o que se toca ao vivo vai só para os outros, e não fica na música', async () => {
  app = await abrir()
  const codigo = novoCodigo()
  const ana = await entrar(codigo)
  const bia = await entrar(codigo)
  const antes = ana.musica.notas.length
  await ana.call('tocarNotas', {
    f: 'f1',
    sons: [
      [36, 500],
      ['x', 'y'],
    ],
  })
  await until(() => bia.events.some(({ event }) => event === 'toque'))
  expect(bia.events.find(({ event }) => event === 'toque')?.data).toMatchObject({
    f: 'f1',
    cor: 2,
    sons: [
      [36, 127],
      [60, 0],
    ],
  })
  expect(ana.events.filter(({ event }) => event === 'toque')).toEqual([])
  expect(ana.musica.notas).toHaveLength(antes)
})
