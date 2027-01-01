import { expect, it } from 'bun:test'
import { Glob } from 'bun'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PAGINAS_ANTIGAS, SECOES_ANTIGAS } from '../app/client/src/docs/enderecos-antigos'
import { lerBlocos } from '../app/client/src/docs/blocos'
import { lerPagina, lerSecoes, slugDe } from '../app/client/src/docs/leitura'
import { buscar, criarIndice } from '../app/client/src/docs/procurar'
import { menu } from '../conteudo/menu'

const raiz = join(import.meta.dir, '..')
const lerTudo = (idioma: string) =>
  [...new Glob(`conteudo/${idioma}/**/*.md`).scanSync(raiz)].map((caminho) => {
    const normal = `/${caminho.replaceAll('\\', '/')}`
    return lerPagina(slugDe(normal), readFileSync(join(raiz, caminho), 'utf8'))
  })

const paginas = lerTudo('pt-BR')
const traducoes = lerTudo('en')
const secoes = new Map(paginas.map(({ slug, corpo }) => [slug, lerSecoes(corpo).map(({ id }) => id)]))

function linkQuebrado(link: string): boolean {
  const [caminho = '', ancora] = link.split('#')
  if (caminho === '/' || caminho === '/docs') return false
  const ids = secoes.get(caminho.replace(/^\/docs\//, ''))
  return !ids || (ancora !== undefined && !ids.includes(ancora))
}

it('o menu e a pasta de conteúdo têm as mesmas páginas', () => {
  const noMenu = menu.flatMap((grupo) => [...grupo.paginas] as string[])
  expect(paginas.map(({ slug }) => slug).sort()).toEqual(noMenu.sort())
  for (const { slug } of traducoes) expect(noMenu).toContain(slug)
})

it('os links entre páginas existem, com a seção', () => {
  const quebrados = [...paginas, ...traducoes].flatMap(({ slug, corpo }) =>
    [...corpo.matchAll(/\]\((\/[^)]*)\)/g)].flatMap(([, link = '']) => (linkQuebrado(link) ? [`${slug}: ${link}`] : [])),
  )
  expect(quebrados).toEqual([])
})

it('nenhuma página depende de um arquivo deste repositório no GitHub: o link quebra enquanto ele não for enviado', () => {
  const links = [...paginas, ...traducoes].filter(({ corpo }) => /LiveComponentsDocs\/(blob|tree|raw)\//.test(corpo))
  expect(links.map(({ slug }) => slug)).toEqual([])
})

it('os endereços do site anterior levam a páginas que existem', () => {
  expect([...Object.values(PAGINAS_ANTIGAS), ...Object.values(SECOES_ANTIGAS)].filter(linkQuebrado)).toEqual([])
})

it('todo bloco de código diz de que arquivo é, para poder ser testado', () => {
  const soltos = [...paginas, ...traducoes].flatMap(({ slug, corpo }) =>
    lerBlocos(corpo).flatMap(({ lang, arquivo }) =>
      ['ts', 'tsx', 'css', 'json', 'sql'].includes(lang) && !arquivo ? [slug] : [],
    ),
  )
  expect(soltos).toEqual([])
})

it('o código da demonstração que a página mostra é o que está rodando', () => {
  const iguais = [
    ...['live/LiveContador.ts', 'live/LiveFicha.ts', 'live/LiveEnvio.ts', 'live/LiveConversa.ts'],
    ...['live/rooms/ConversaRoom.ts', 'jobs/limparUploads.ts'],
  ]
  const blocos = paginas.flatMap(({ corpo }) => lerBlocos(corpo))
  for (const nome of iguais) {
    const arquivo = `app/server/${nome}`
    expect(existsSync(join(raiz, arquivo))).toBe(true)
    const mostrado = blocos.find((bloco) => bloco.arquivo === arquivo)?.codigo
    expect(mostrado).toBe(readFileSync(join(raiz, arquivo), 'utf8').replaceAll('\r\n', '\n').trim())
  }
})

it('a busca acha sem acento e abre na seção certa', () => {
  const [primeiro] = buscar(criarIndice(paginas), 'sessao')
  expect(primeiro).toMatchObject({ slug: 'guias/login', id: 'sessao' })
  expect(buscar(criarIndice(paginas), 'esqueci a senha')[0]).toMatchObject({ slug: 'guias/contas' })
  expect(buscar(criarIndice(paginas), 'xyzzy')).toEqual([])
})

it('a busca acha a página pelo nome que está no endereço', () => {
  expect(buscar(criarIndice(paginas), 'novidades')[0]).toMatchObject({ slug: 'novidades', id: '' })
})

it('a busca em inglês acha também o que ainda não foi traduzido, e avisa', () => {
  const indice = criarIndice(traducoes, paginas)
  for (const termo of ['testLive', 'websocket', 'defineProxy']) {
    expect(buscar(indice, termo)[0]).toMatchObject({ emPortugues: true })
  }
  expect(new Set(indice.map(({ slug }) => slug)).size).toBe(paginas.length)
  for (const { slug } of traducoes) {
    expect(indice.filter((trecho) => trecho.slug === slug && trecho.emPortugues)).toEqual([])
  }
})
