import type { Href } from '@core/utils/href'

// Os endereços de live-docs.marcosbrendon.com e para onde foram.

export const PAGINAS_ANTIGAS: Record<string, Href> = {
  home: '/',
  roda: '/',
  'api-test': '/docs/guias/api',
  form: '/docs/guias/tempo-real#campos-de-formulario',
  counter: '/docs/guias/tempo-real',
  upload: '/docs/guias/arquivos',
  'shared-counter': '/docs/guias/salas',
  'room-chat': '/docs/guias/salas',
  chat: '/docs/guias/salas',
  auth: '/docs/guias/login',
  'ping-pong': '/docs/como-funciona#o-que-viaja-na-conexao',
  clock: '/docs/guias/tempo-real#o-servidor-tambem-comeca-a-conversa',
  cursors: '/docs/guias/salas',
}

const TEMPO_REAL = '/docs/guias/tempo-real'
const SALAS = '/docs/guias/salas'
const SERVIDOR = '/docs/referencia/live-servidor' as const // sem o const, a chave `constructor` o alarga para string

export const SECOES_ANTIGAS: Record<string, Href> = {
  overview: '/docs/como-funciona',
  architecture: '/docs/como-funciona#o-que-viaja-na-conexao',
  packages: '/docs/guias/outros-servidores',
  installation: '/docs/comece-aqui',
  'framework-setup': '/docs/guias/outros-servidores',
  'server-component': TEMPO_REAL,
  'client-component': TEMPO_REAL,
  result: TEMPO_REAL,
  'direct-access': SERVIDOR,
  'set-state': SERVIDOR,
  'set-value': SERVIDOR,
  'field-binding': `${TEMPO_REAL}#campos-de-formulario`,
  rooms: SALAS,
  'room-emit': SALAS,
  'room-listen': SALAS,
  'room-demo': SALAS,
  'cursors-demo': SALAS,
  'room-flow': SALAS,
  'typed-rooms': SALAS,
  'server-tasks': `${TEMPO_REAL}#o-servidor-tambem-comeca-a-conversa`,
  lifecycle: SERVIDOR,
  constructor: SERVIDOR,
  'state-signing': '/docs/como-funciona',
  'cluster-overview': '/docs/limites',
  'cluster-setup': '/docs/limites',
  'cluster-keys': '/docs/limites',
  'cluster-failover': '/docs/limites',
  'cluster-custom': '/docs/limites',
  'client-api': '/docs/referencia/live-navegador',
  'server-api': SERVIDOR,
  rules: SERVIDOR,
}
