// Baixado só quando a busca abre.
import { criarIndice } from './procurar'
import { lerPagina, slugDe } from './leitura'

const brutos = import.meta.glob<string>('../../../../conteudo/pt-BR/**/*.md', { query: '?raw', import: 'default', eager: true })

export const paginas = Object.entries(brutos).map(([caminho, bruto]) => lerPagina(slugDe(caminho), bruto))
export const indice = criarIndice(paginas)
