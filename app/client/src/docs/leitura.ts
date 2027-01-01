// Um arquivo de conteúdo vira página: cabeçalho, título das seções e texto para a busca.

export interface Pagina {
  slug: string
  titulo: string
  descricao: string
  corpo: string
  secoes: Secao[]
}

export interface Secao {
  id: string
  nivel: number
  titulo: string
}

/** ---
 *  titulo: ...
 *  descricao: ...
 *  ---
 *  Numa tradução, `original` é a página em português: a seção fica com o mesmo endereço nos dois idiomas. */
export function lerPagina(slug: string, bruto: string, original?: Pagina): Pagina {
  const texto = bruto.replaceAll('\r\n', '\n')
  const [, cabecalho = '', corpo = ''] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(texto) ?? []
  const campo = (nome: string) => new RegExp(`^${nome}: *(.+)$`, 'm').exec(cabecalho)?.[1]?.trim()
  const titulo = campo('titulo')
  const descricao = campo('descricao')
  if (!titulo || !descricao) throw new Error(`conteudo: ${slug} precisa de titulo e descricao no cabeçalho`)
  const secoes = lerSecoes(corpo).map((secao, i) => ({ ...secao, id: original?.secoes[i]?.id ?? secao.id }))
  return { slug, titulo, descricao, corpo, secoes }
}

/** `../../../../conteudo/pt-BR/guias/salas.md` → `guias/salas` */
export const slugDe = (caminho: string) => caminho.replace(/^.*\/conteudo\/[^/]+\//, '').replace(/\.md$/, '')

export const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Texto puro de um título escrito em Markdown. */
export const semMarcas = (texto: string) => texto.replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim()

/** Dá a cada título um endereço, sem repetir na página. */
function criarIds() {
  const usados = new Map<string, number>()
  return (titulo: string) => {
    const base = semAcento(semMarcas(titulo)).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const vezes = usados.get(base) ?? 0
    usados.set(base, vezes + 1)
    return vezes ? `${base}-${vezes + 1}` : base
  }
}

/** Os títulos `##` e `###`, fora dos blocos de código. */
function lerSecoes(corpo: string): Secao[] {
  const novoId = criarIds()
  return [...corpo.replace(/^```[\s\S]*?^```$/gm, '').matchAll(/^(#{2,3}) +(.+)$/gm)].map(([, marcas = '', titulo = '']) => ({
    id: novoId(titulo),
    nivel: marcas.length,
    titulo: semMarcas(titulo),
  }))
}
