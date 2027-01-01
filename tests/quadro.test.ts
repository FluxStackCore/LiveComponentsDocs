import { afterEach, expect, it } from 'bun:test'
import { testLive } from '@fluxstack/live-client/testing'
import { LiveQuadro } from '@server/live/LiveQuadro'
import { QuadroRoom } from '@server/live/rooms/QuadroRoom'

const abrir = () => testLive({ components: [LiveQuadro], rooms: [QuadroRoom] })
let app: Awaited<ReturnType<typeof abrir>>
afterEach(() => app.close())

const CODIGO = 'abcdefghij12'
async function entrar(quem: string, codigo = CODIGO) {
  const pessoa = await (await app.connect()).mount(LiveQuadro)
  await pessoa.call('entrar', { codigo, quem, cor: 3 })
  await app.settle()
  return Object.assign(pessoa, {
    tracos: () => Object.values(pessoa.room<QuadroRoom>(`quadro:${codigo}`).state.tracos ?? {}),
  })
}

it('o traço cresce na tela do outro, quem chega depois vê tudo, e limpar limpa para todos', async () => {
  app = await abrir()
  const ana = await entrar('Ana')
  const bia = await entrar('Bia')
  await ana.call('riscar', { n: 1, pontos: [0, 0, 10, 10] })
  await ana.call('riscar', { n: 1, pontos: [0, 0, 10, 10, 20, 15] })
  await bia.call('riscar', { n: 1, pontos: [5, 5] })
  await app.settle()
  const esperado = [
    { quem: 'Ana', cor: 3, pontos: [0, 0, 10, 10, 20, 15] },
    { quem: 'Bia', cor: 3, pontos: [5, 5] },
  ]
  expect(bia.tracos()).toEqual(esperado)
  expect(ana.tracos()).toEqual(esperado)
  const caio = await entrar('Caio')
  expect(caio.tracos()).toEqual(esperado)
  await bia.call('limpar', {})
  await app.settle()
  for (const quem of [ana, bia, caio]) expect(quem.tracos()).toEqual([])
  await ana.call('riscar', { n: 2, pontos: [1, 1] })
  await app.settle()
  expect(caio.tracos()).toEqual([{ quem: 'Ana', cor: 3, pontos: [1, 1] }])
})

it('um quadro não vê o outro, e o que não é traço não entra', async () => {
  app = await abrir()
  const ana = await entrar('Ana')
  const outra = await entrar('Outra', 'zzzzzzzzzz99')
  for (const ruim of [{ n: 'x', pontos: [1] }, { n: 1, pontos: 'y' }, { n: 1, pontos: Array(401).fill(1) }, {}])
    await ana.call('riscar', ruim)
  await ana.call('riscar', { n: 1, pontos: [-5, 900, 'z', null] })
  await app.settle()
  expect(ana.tracos()).toEqual([{ quem: 'Ana', cor: 3, pontos: [0, 100, 0, 0] }])
  expect(outra.tracos()).toEqual([])
  await expect(ana.call('entrar', { codigo: 'zzzzzzzzzz99', quem: 'Ana', cor: 1 })).rejects.toThrow('não existe')
  const fora = await (await app.connect()).mount(LiveQuadro)
  await fora.call('riscar', { n: 1, pontos: [1, 1] })
  await expect(fora.call('entrar', { codigo: '../x', quem: 'x', cor: 1 })).rejects.toThrow('não existe')
})
