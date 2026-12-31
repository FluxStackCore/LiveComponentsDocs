// Lê os blocos de código dos arquivos de conteúdo. Usado pelo site e por scripts/testar-exemplos.ts:
// o que a pessoa copia é o que o teste roda.
//
//   ```tsx app/client/src/pages/ola.tsx          arquivo inteiro
//   ```ts app/server/routes/index.ts mudar       só as linhas que mudam, com + e -
//   ```bash                                      comando; sem caminho
//   ```bash sozinho                              comando que não faz parte do passo a passo
//   ```tsx trecho                                pedaço de um arquivo já mostrado na mesma página

export interface Bloco {
  lang: string
  /** Caminho do arquivo no projeto. */
  arquivo?: string | undefined
  opcoes: string[]
  codigo: string
}

export interface Linha {
  tipo: 'igual' | 'mais' | 'menos'
  texto: string
}

const OPCOES = ['mudar', 'sozinho', 'trecho']

export function lerInfo(info = ''): Omit<Bloco, 'codigo'> {
  const [lang = '', ...resto] = info.trim().split(/\s+/)
  return {
    lang,
    arquivo: resto.find((parte) => !OPCOES.includes(parte)),
    opcoes: resto.filter((parte) => OPCOES.includes(parte)),
  }
}

export function lerBlocos(markdown: string): Bloco[] {
  return [...markdown.replaceAll('\r\n', '\n').matchAll(/^```(\S.*)\n([\s\S]*?)^```$/gm)].map(([, info, codigo = '']) => ({
    ...lerInfo(info),
    codigo: codigo.replace(/\n$/, ''),
  }))
}

/** As linhas de um bloco `mudar`: a primeira letra diz o que fazer com ela. */
export function lerMudanca(codigo: string): Linha[] {
  return codigo.split('\n').map((linha) => ({
    tipo: linha.startsWith('+') ? 'mais' : linha.startsWith('-') ? 'menos' : 'igual',
    texto: linha === '...' ? linha : linha.slice(1), // `...` separa dois trechos do mesmo arquivo
  }))
}

/** O que copiar de uma mudança: só as linhas novas. */
export const linhasNovas = (linhas: Linha[]): string =>
  linhas.flatMap(({ tipo, texto }) => (tipo === 'mais' ? [texto] : [])).join('\n')
