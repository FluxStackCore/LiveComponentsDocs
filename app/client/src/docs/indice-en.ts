// Baixado só quando a busca abre.
import { paginas } from './indice-pt-BR'
import { criarIndice } from './procurar'
import { lerPagina, slugDe } from './leitura'

const brutos = import.meta.glob<string>('../../../../conteudo/en/**/*.md', { query: '?raw', import: 'default', eager: true })

export const indice = criarIndice(
  Object.entries(brutos).map(([caminho, bruto]) => {
    const slug = slugDe(caminho)
    return lerPagina(slug, bruto, paginas.find((pagina) => pagina.slug === slug))
  }),
  paginas,
)
