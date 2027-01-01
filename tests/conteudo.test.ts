import { expect, it } from 'bun:test'
import { Glob } from 'bun'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { marked } from 'marked'
import { PAGINAS_ANTIGAS, SECOES_ANTIGAS } from '../app/client/src/docs/enderecos-antigos'
import { lerBlocos } from '../app/client/src/docs/blocos'
import { lerPagina, slugDe, type Pagina } from '../app/client/src/docs/leitura'
import { buscar, criarIndice } from '../app/client/src/docs/procurar'
import { menu } from '../conteudo/menu'

const raiz = join(import.meta.dir, '..')
const lerTudo = (idioma: string, originais: Pagina[] = []) =>
  [...new Glob(`conteudo/${idioma}/**/*.md`).scanSync(raiz)].map((caminho) => {
    const slug = slugDe(`/${caminho.replaceAll('\\', '/')}`)
    return lerPagina(slug, readFileSync(join(raiz, caminho), 'utf8'), originais.find((pagina) => pagina.slug === slug))
  })

const paginas = lerTudo('pt-BR')
const traducoes = lerTudo('en', paginas)
const originalDe = (slug: string) => paginas.find((pagina) => pagina.slug === slug)
const secoes = new Map(paginas.map(({ slug, secoes }) => [slug, secoes.map(({ id }) => id)]))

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

it('a tradução tem as seções da página em português, na mesma ordem e com o mesmo endereço', () => {
  const forma = (pagina: Pagina | undefined) => pagina?.secoes.map(({ id, nivel }) => `${'#'.repeat(nivel)} ${id}`)
  for (const pagina of traducoes) {
    expect({ slug: pagina.slug, secoes: forma(pagina) }).toEqual({ slug: pagina.slug, secoes: forma(originalDe(pagina.slug)) })
  }
})

it('a seção traduzida usa o endereço da original, na página e na busca', () => {
  const pagina = (corpo: string) => `---\ntitulo: T\ndescricao: D\n---\n${corpo}`
  const original = lerPagina('x', pagina('## Criar o projeto\n\n### Opções\n\n## Opções\n'))
  const traducao = lerPagina('x', pagina('## Create the project\n\n```bash\n## no\n```\n\n### Options\n\n## Options\n'), original)
  const ids = ['criar-o-projeto', 'opcoes', 'opcoes-2']
  expect(traducao.secoes.map(({ id }) => id)).toEqual(ids)
  expect(traducao.secoes[0]?.titulo).toBe('Create the project')
  expect(criarIndice([traducao]).map(({ id }) => id)).toEqual(['', ...ids])
})

it('o site mostra os mesmos títulos que a busca e o índice da página conhecem', () => {
  for (const { slug, corpo, secoes } of [...paginas, ...traducoes]) {
    const mostrados = marked.lexer(corpo).flatMap((token) => (token.type === 'heading' ? [token.depth] : []))
    expect({ slug, niveis: mostrados }).toEqual({ slug, niveis: secoes.map(({ nivel }) => nivel) })
  }
})

it('a tradução tem os mesmos blocos de código, e cada arquivo tem sempre o mesmo nome em inglês', () => {
  const forma = (corpo: string) => lerBlocos(corpo).map(({ lang, opcoes, arquivo }) => [lang, ...opcoes, arquivo && extname(arquivo)].join(' '))
  const nomes = new Map<string, Set<string>>()
  for (const { slug, corpo } of traducoes) {
    const original = originalDe(slug)?.corpo ?? ''
    expect({ slug, blocos: forma(corpo) }).toEqual({ slug, blocos: forma(original) })
    const emIngles = lerBlocos(corpo)
    for (const [i, { arquivo }] of lerBlocos(original).entries()) {
      const nome = emIngles[i]?.arquivo
      if (arquivo && nome) nomes.set(arquivo, (nomes.get(arquivo) ?? new Set()).add(nome))
    }
  }
  expect([...nomes].flatMap(([arquivo, traduzidos]) => (traduzidos.size > 1 ? [[arquivo, ...traduzidos]] : []))).toEqual([])
})

it('a tradução leva aos mesmos lugares', () => {
  const links = (corpo = '') => [...corpo.matchAll(/\]\((\/docs[^)]*|https?:[^)]*)\)/g)].map(([, link]) => link).sort()
  for (const { slug, corpo } of traducoes) {
    expect({ slug, links: links(corpo) }).toEqual({ slug, links: links(originalDe(slug)?.corpo) })
  }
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
  const indice = criarIndice(
    traducoes.filter(({ slug }) => slug === 'comece-aqui'),
    paginas,
  )
  for (const termo of ['testLive', 'websocket', 'defineProxy']) {
    expect(buscar(indice, termo)[0]).toMatchObject({ emPortugues: true })
  }
  expect(new Set(indice.map(({ slug }) => slug)).size).toBe(paginas.length)
  expect(indice.filter((trecho) => trecho.slug === 'comece-aqui' && trecho.emPortugues)).toEqual([])
})

it('a busca em inglês acha palavras em inglês e abre na seção certa', () => {
  const indice = criarIndice(traducoes, paginas)
  expect(buscar(indice, 'create a page')[0]).toMatchObject({ slug: 'comece-aqui', id: '2-criar-uma-pagina', emPortugues: false })
})
