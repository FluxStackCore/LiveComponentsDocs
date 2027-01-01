// A busca do site: a mesma função na janela (Ctrl+K) e na página /busca, que funciona sem JavaScript.
import { criarIds, semAcento, semMarcas, type Pagina } from './leitura'

export interface Trecho {
  slug: string
  pagina: string
  /** Vazio no começo da página, antes do primeiro `##`. */
  secao: string
  id: string
  texto: string
  /** A página ainda não foi traduzida, e o texto está em português. */
  emPortugues: boolean
}

export interface Resultado extends Trecho {
  resumo: string
}

/** Um trecho por seção, para o resultado abrir no lugar certo. Sem tradução, vale a página em português, como no site. */
export function criarIndice(paginas: Pagina[], originais: Pagina[] = []): Trecho[] {
  const traduzidas = new Set(paginas.map(({ slug }) => slug))
  const faltam = originais.filter(({ slug }) => !traduzidas.has(slug))
  return [...lerTrechos(paginas, false), ...lerTrechos(faltam, true)]
}

function lerTrechos(paginas: Pagina[], emPortugues: boolean): Trecho[] {
  return paginas.flatMap(({ slug, titulo, descricao, corpo }) => {
    const novoId = criarIds()
    const trechos: Trecho[] = [{ slug, pagina: titulo, secao: '', id: '', texto: descricao, emPortugues }]
    let noCodigo = false
    for (const linha of corpo.split('\n')) {
      if (linha.startsWith('```')) noCodigo = !noCodigo
      const [, nome] = noCodigo ? [] : (/^#{2,3} +(.+)$/.exec(linha) ?? [])
      if (nome) trechos.push({ slug, pagina: titulo, secao: semMarcas(nome), id: novoId(nome), texto: '', emPortugues })
      else if (!linha.startsWith('```')) {
        const atual = trechos.at(-1)
        const limpa = noCodigo ? linha.trim() : semMarcas(linha.replace(/^[\s>|*#-]+/, '').replaceAll('|', ' '))
        if (atual && limpa) atual.texto += ` ${limpa}`
      }
    }
    return trechos
  })
}

function resumir(texto: string, termo: string): string {
  const onde = Math.max(0, semAcento(texto).indexOf(termo))
  const inicio = onde < 50 ? 0 : texto.indexOf(' ', onde - 40) + 1
  return `${inicio > 0 ? '… ' : ''}${texto.slice(inicio, inicio + 130).trim()}${texto.length > inicio + 130 ? ' …' : ''}`
}

/** Todas as palavras têm de aparecer. Título vale mais que texto, e a abertura da página mais que o meio dela. */
export function buscar(indice: Trecho[], pergunta: string, limite = 12): Resultado[] {
  const todos = semAcento(pergunta).split(/\s+/).filter(Boolean)
  // "a", "de" e "o" aparecem em toda página: só contam se não há mais nada.
  const longos = todos.filter((termo) => termo.length > 2)
  const termos = longos.length > 0 ? longos : todos
  if (termos.length === 0) return []
  const achados = indice.flatMap((trecho) => {
    // O endereço também é nome da página: "novidades" acha "O que há na 1.26".
    const nome = trecho.secao ? trecho.pagina : `${trecho.pagina} ${trecho.slug.split('/').at(-1)}`
    const [pagina, secao, texto] = [semAcento(nome), semAcento(trecho.secao), semAcento(trecho.texto)]
    let pontos = 0
    for (const termo of termos) {
      const nota =
        (secao.includes(termo) ? 6 : 0) + (pagina.includes(termo) ? (trecho.secao ? 2 : 10) : 0) + (texto.includes(termo) ? (trecho.secao ? 1 : 3) : 0)
      if (nota === 0) return []
      pontos += nota
    }
    return [{ pontos, trecho }]
  })
  return achados
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, limite)
    .map(({ trecho }) => ({ ...trecho, resumo: resumir(trecho.texto.trim(), termos[0] ?? '') }))
}
