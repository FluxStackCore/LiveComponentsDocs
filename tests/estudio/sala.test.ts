import { afterEach, expect, it } from 'bun:test'
import { testLive, until } from '@fluxstack/live-client/testing'
import { LiveEstudio } from '@server/live/LiveEstudio'
import { EstudioRoom, type Pessoa } from '@server/live/rooms/EstudioRoom'
import { COMPASSO, LIMITES } from '@shared/estudio/musica'

const abrir = () => testLive({ components: [LiveEstudio], rooms: [EstudioRoom] })
let app: Awaited<ReturnType<typeof abrir>>
afterEach(() => app.close())

let vez = 0
const novoCodigo = () => `sala${String(vez++).padStart(8, '0')}`

async function entrar(codigo: string, nome = 'Ana') {
  const pessoa = await (await app.connect()).mount(LiveEstudio)
  await pessoa.call('entrar', { codigo, nome, cor: 2 })
  return pessoa
}
const nota = (id: string, mais = {}) => ({ id, f: 'f1', i: 0, d: 12, n: 36, v: 100, ...mais })

it('o que uma pessoa muda chega à outra, e quem entra depois recebe tudo', async () => {
  app = await abrir()
  const codigo = novoCodigo()
  const ana = await entrar(codigo)
  const bia = await entrar(codigo, 'Bia')
  await ana.call('exemplo', { nome: 'vazia' })
  await ana.call('editar', { por: [nota('a'), nota('b', { i: 48 })] })
  await bia.waitFor(({ notas }) => notas.length === 2)
  await bia.call('editar', { por: [nota('a', { n: 38 })], tirar: ['b'] })
  await ana.waitFor(({ notas }) => notas.length === 1 && notas[0]?.n === 38)
  const caio = await entrar(codigo, 'Caio')
  expect(caio.state.notas).toEqual([nota('a', { n: 38 })])
  await until(() => ana.room<EstudioRoom>(`estudio:${codigo}`).presence.length === 3)
  expect(ana.room<EstudioRoom>(`estudio:${codigo}`).presence.map((pessoa: Partial<Pessoa>) => pessoa.nome).sort()).toEqual(['Ana', 'Bia', 'Caio'])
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
  const copia = { nome: 'Da cópia', compassos: 2, faixas: [{ id: 'f1', som: 'bateria' }], notas: [nota('a')] }
  await ana.call('abrir', { musica: copia, seIntacta: true })
  expect(ana.state.estudio?.nome).toBe('Da cópia')
  await ana.call('abrir', { musica: { ...copia, nome: 'Outra' }, seIntacta: true })
  expect(ana.state.estudio?.nome).toBe('Da cópia')
})

it('o servidor recusa o que não cabe', async () => {
  app = await abrir()
  const fora = await (await app.connect()).mount(LiveEstudio)
  await expect(fora.call('editar', { por: [nota('a')] })).rejects.toThrow('Entre numa sala')
  await expect(fora.call('entrar', { codigo: '../outra', nome: 'x', cor: 1 })).rejects.toThrow('não é de uma sala')
  await expect(fora.set('notas', [])).rejects.toThrow()

  const ana = await entrar(novoCodigo())
  await ana.call('exemplo', { nome: 'vazia' })
  await ana.call('editar', { por: [nota('a', { f: 'nenhuma' }), nota('b', { i: 99 * COMPASSO }), null, 'x', nota('c', { n: 1e9 })] })
  expect(ana.state.notas).toEqual([nota('c', { n: 127 })])
  await expect(ana.call('abrir', { musica: { faixas: 'não' } })).rejects.toThrow()
  for (let i = ana.state.faixas.length; i < LIMITES.faixas; i++) await ana.call('novaFaixa', { som: 'piano' })
  await expect(ana.call('novaFaixa', { som: 'piano' })).rejects.toThrow('12 faixas')
  await expect(ana.call('novaFaixa', { som: 'constructor' })).rejects.toThrow()
  const nomes = ana.state.faixas.length
  await ana.call('exemplo', { nome: 'constructor' })
  expect(ana.state.faixas).toHaveLength(nomes)
})

it('encurtar a música corta as notas que sobram', async () => {
  app = await abrir()
  const ana = await entrar(novoCodigo())
  await ana.call('exemplo', { nome: 'vazia' })
  await ana.call('editar', { por: [nota('a', { i: COMPASSO - 12, d: 48, f: 'f3' }), nota('b', { i: COMPASSO * 2 })] })
  await ana.call('repetir', { trecho: { de: COMPASSO, ate: COMPASSO * 2 } })
  await ana.call('ajustar', { compassos: 1 })
  expect(ana.state.notas).toEqual([nota('a', { i: COMPASSO - 12, d: 12, f: 'f3' })])
  expect(ana.state.estudio?.trecho).toBeFalsy()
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
  const antes = ana.state.notas.length
  await ana.call('tocarNotas', { f: 'f1', sons: [[36, 500], ['x', 'y']] })
  await until(() => bia.events.some(({ event }) => event === 'toque'))
  expect(bia.events.find(({ event }) => event === 'toque')?.data).toMatchObject({ f: 'f1', cor: 2, sons: [[36, 127], [60, 0]] })
  expect(ana.events.filter(({ event }) => event === 'toque')).toEqual([])
  expect(ana.state.notas).toHaveLength(antes)
})
