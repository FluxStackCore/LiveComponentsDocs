// A ordem das páginas no menu e nos botões "anterior" e "próxima". Uma página nova é um arquivo em
// conteudo/pt-BR/ e uma linha aqui. O nome do grupo fica em app/client/src/messages/.
export const menu = [
  { grupo: 'inicio', paginas: ['comece-aqui', 'como-funciona', 'novidades', 'vindo-do-next', 'limites'] },
  {
    grupo: 'tutorial',
    paginas: [
      'tutorial/1-projeto',
      'tutorial/2-paginas',
      'tutorial/3-banco',
      'tutorial/4-formulario',
      'tutorial/5-tempo-real',
      'tutorial/6-permissoes',
      'tutorial/7-testes',
      'tutorial/8-publicar',
    ],
  },
  {
    grupo: 'guias',
    paginas: [
      'guias/paginas',
      'guias/dados-e-cache',
      'guias/parte-pessoal',
      'guias/formularios',
      'guias/api',
      'guias/regras-de-pedido',
      'guias/tempo-real',
      'guias/salas',
      'guias/login',
      'guias/contas',
      'guias/banco',
      'guias/postgres',
      'guias/arquivos',
      'guias/imagens-e-fontes',
      'guias/outros-servidores',
      'guias/idiomas',
      'guias/segundo-plano',
      'guias/testes',
      'guias/publicar',
      'guias/trocar-de-versao',
      'guias/monitorar',
      'guias/atualizar',
      'guias/problemas',
    ],
  },
  {
    grupo: 'referencia',
    paginas: [
      'referencia/paginas',
      'referencia/cache',
      'referencia/acoes',
      'referencia/live-servidor',
      'referencia/live-navegador',
      'referencia/configuracao',
      'referencia/linha-de-comando',
      'referencia/pastas',
      'versao-1-26',
    ],
  },
] as const

export type Grupo = (typeof menu)[number]['grupo']
