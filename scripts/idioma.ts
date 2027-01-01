// O idioma das páginas que os outros dois scripts testam: `--idioma en`, ou `en:` na frente do nome de uma delas.
import { existsSync } from 'node:fs'
import { join } from 'node:path'

export const PADRAO = 'pt-BR'

export function lerIdioma(argumentos: string[]): { idioma: string; resto: string[] } {
  const onde = argumentos.indexOf('--idioma')
  if (onde < 0) return { idioma: PADRAO, resto: argumentos }
  const idioma = argumentos[onde + 1] ?? ''
  if (!idioma || !existsSync(join(import.meta.dir, '..', 'conteudo', idioma))) {
    throw new Error(`--idioma: não existe conteudo/${idioma}`)
  }
  return { idioma, resto: argumentos.toSpliced(onde, 2) }
}

/** `en:guias/api` → `guias/api`, em inglês. */
export function lerNome(pagina: string, padrao = PADRAO): { slug: string; idioma: string } {
  const [slug = '', idioma = padrao] = pagina.split(':').reverse()
  return { slug, idioma }
}
