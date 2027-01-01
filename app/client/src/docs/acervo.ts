// As páginas da documentação, lidas de conteudo/. Só no servidor.
import { menu, type Grupo } from '../../../../conteudo/menu'
import { lerPagina, slugDe, type Pagina } from './leitura'

const brutos = {
  'pt-BR': import.meta.glob<string>('../../../../conteudo/pt-BR/**/*.md', { query: '?raw', import: 'default', eager: true }),
  en: import.meta.glob<string>('../../../../conteudo/en/**/*.md', { query: '?raw', import: 'default', eager: true }),
}

export type Idioma = keyof typeof brutos
const PADRAO: Idioma = 'pt-BR'

function ler(arquivos: Record<string, string>, originais?: Map<string, Pagina>) {
  return new Map(
    Object.entries(arquivos).map(([caminho, bruto]) => {
      const slug = slugDe(caminho)
      return [slug, lerPagina(slug, bruto, originais?.get(slug))]
    }),
  )
}

const originais = ler(brutos[PADRAO])
const acervo: Record<Idioma, Map<string, Pagina>> = { 'pt-BR': originais, en: ler(brutos.en, originais) }

const ordem = menu.flatMap(({ grupo, paginas }) => paginas.map((slug) => ({ grupo: grupo as Grupo, slug: slug as string })))

for (const slug of acervo[PADRAO].keys()) {
  if (!ordem.some((item) => item.slug === slug)) throw new Error(`conteudo/menu.ts: falta a página ${slug}`)
}
for (const { slug } of ordem) {
  if (!acervo[PADRAO].has(slug)) throw new Error(`conteudo/menu.ts: não existe conteudo/pt-BR/${slug}.md`)
}

export interface PaginaAberta extends Pagina {
  grupo: Grupo
  /** `false`: ainda não há tradução, e o texto está em português. */
  traduzida: boolean
}

export function abrir(idioma: Idioma, slug: string): PaginaAberta | undefined {
  const pagina = acervo[idioma].get(slug) ?? acervo[PADRAO].get(slug)
  const grupo = ordem.find((item) => item.slug === slug)?.grupo
  return pagina && grupo && { ...pagina, grupo, traduzida: acervo[idioma].has(slug) }
}

/** As páginas escritas neste idioma, na ordem do menu. */
export const escritasEm = (idioma: Idioma): Pagina[] =>
  ordem.flatMap(({ slug }) => acervo[idioma].get(slug) ?? [])

export const grupos = (idioma: Idioma) =>
  menu.map(({ grupo, paginas }) => ({ grupo, paginas: paginas.flatMap((slug) => abrir(idioma, slug) ?? []) }))

export function vizinhas(idioma: Idioma, slug: string) {
  const onde = ordem.findIndex((item) => item.slug === slug)
  const em = (posicao: number) => {
    const item = ordem[posicao]
    return item && abrir(idioma, item.slug)
  }
  return { anterior: em(onde - 1), proxima: em(onde + 1) }
}
