/**
 * Prova todos os exemplos das páginas, cada grupo num projeto novo criado pelo create-fluxstack do npm:
 * escreve os arquivos, roda os comandos, confere os tipos, roda os testes e faz o build.
 *
 *   bun scripts/testar-tudo.ts <pasta de trabalho>              tudo (uns dez minutos)
 *   bun scripts/testar-tudo.ts <pasta de trabalho> guias/banco  só estas páginas
 *
 * A pasta de trabalho precisa ficar fora deste repositório. Os projetos continuam lá, para abrir e olhar.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { FLUXSTACK_VERSION } from '@core/utils/version'
import { menu } from '../conteudo/menu'

const raiz = join(import.meta.dir, '..')
const [pasta = '', ...escolhidas] = process.argv.slice(2)
if (!pasta) throw new Error('uso: testar-tudo.ts <pasta de trabalho> [página...]')
const trabalho = resolve(pasta)
mkdirSync(trabalho, { recursive: true })

const { NODE_ENV: _deste, ...herdado } = process.env
const ambiente = { ...herdado, SECURITY_CHECK: 'false', CI: 'true' }

async function rodar(comando: string[], cwd: string): Promise<string> {
  const processo = Bun.spawn(comando, { cwd, env: ambiente, stdout: 'pipe', stderr: 'pipe' })
  const [saida, erro] = await Promise.all([new Response(processo.stdout).text(), new Response(processo.stderr).text()])
  if ((await processo.exited) !== 0) throw new Error(`${comando.join(' ')}\n${`${saida}\n${erro}`.trim().slice(-3000)}`)
  return saida
}

/** O que a página manda ter e o teste precisa pôr: pacotes de um `npm install`, e a imagem que a pessoa traria. */
const PACOTES: Record<string, string[]> = {
  'guias/outros-servidores': [
    ...['@fluxstack/live-express', '@fluxstack/live-fastify', 'express', 'ws', 'fastify', '@fastify/websocket'],
    ...['@fluxstack/live-redis', 'ioredis', '@types/express', '@types/ws'],
  ],
}
const ARQUIVOS: Record<string, [de: string, para: string]> = {
  'guias/imagens-e-fontes': ['app/client/public/capa.png', 'app/client/src/pages/quem-somos/capa.png'],
}

/** O tutorial é um projeto só, do começo ao fim; as outras páginas não dependem umas das outras. */
const TUTORIAL = menu.flatMap(({ grupo, paginas }) => (grupo === 'tutorial' ? [...paginas] : []))
const SOLTAS = menu.flatMap(({ grupo, paginas }) => (grupo === 'tutorial' ? [] : [...paginas] as string[]))
const grupos = [[...TUTORIAL], ...SOLTAS.map((pagina) => [pagina]), ['en:comece-aqui']].filter(
  (paginas) => escolhidas.length === 0 || paginas.some((pagina) => escolhidas.includes(pagina)),
)

const textoDe = (pagina: string) => {
  const [slug = '', idioma = 'pt-BR'] = pagina.split(':').reverse()
  return readFileSync(join(raiz, 'conteudo', idioma, `${slug}.md`), 'utf8')
}
const temExemplo = (paginas: string[]) => paginas.some((pagina) => /^(```(ts|tsx|css|sql|json) \S|bun run (make:live|cli generate) )/m.test(textoDe(pagina)))
const bancoDe = (paginas: string[]) => (paginas.includes('guias/postgres') ? 'postgres' : 'sqlite')

async function criarMolde(banco: string): Promise<string> {
  const nome = `molde-${banco}`
  const destino = join(trabalho, nome)
  if (!existsSync(join(destino, 'node_modules'))) {
    rmSync(destino, { recursive: true, force: true })
    console.log(`criando ${nome} com create-fluxstack@${FLUXSTACK_VERSION}...`)
    await rodar(['bunx', `create-fluxstack@${FLUXSTACK_VERSION}`, nome, '--db', banco, '--mode', 'ssr', '--no-git'], trabalho)
  }
  return destino
}

/**
 * Os pacotes do molde, sem copiar: um atalho para cada um. A pasta é do projeto, porque o build guarda em
 * `node_modules/.cache` o que já conferiu, e dois builds ao mesmo tempo no mesmo arquivo o estragam.
 */
function ligarPacotes(molde: string, projeto: string) {
  mkdirSync(join(projeto, 'node_modules'))
  for (const item of readdirSync(join(molde, 'node_modules'), { withFileTypes: true })) {
    if (!item.isDirectory() || ['.cache', '.vite'].includes(item.name)) continue
    symlinkSync(join(molde, 'node_modules', item.name), join(projeto, 'node_modules', item.name), 'junction')
  }
}

async function provar(paginas: string[]): Promise<string> {
  const molde = await moldes.get(bancoDe(paginas))!
  const projeto = join(trabalho, (paginas[0] ?? '').replace(/[/:]/g, '-'))
  // recursive apaga os atalhos de node_modules, e não o que há neles
  rmSync(projeto, { recursive: true, force: true })
  const instala = paginas.some((pagina) => /(bun add|npm install) /.test(textoDe(pagina)))
  cpSync(molde, projeto, { recursive: true, filter: (caminho) => instala || caminho !== join(molde, 'node_modules') })
  if (!instala) ligarPacotes(molde, projeto)

  for (const pagina of paginas) {
    if (PACOTES[pagina]) await rodar(['bun', 'add', ...PACOTES[pagina]], projeto)
    const arquivo = ARQUIVOS[pagina]
    if (arquivo) cpSync(join(raiz, arquivo[0]), join(projeto, arquivo[1]))
  }

  const saida = await rodar(['bun', join(raiz, 'scripts/testar-exemplos.ts'), projeto, ...paginas, '--comandos'], raiz)
  if (!temExemplo(paginas)) return 'sem código de projeto'
  // O build confere os tipos e os endereços dos links, e monta cada página.
  const passos = [
    ['bun', 'test'],
    ['bun', 'run', 'build', ...(paginas.includes('guias/postgres') ? ['--skip-type-check'] : [])],
  ]
  if (paginas.includes('guias/postgres')) passos.splice(0, 2, ['bunx', 'tsc', '--noEmit']) // sem um Postgres no ar
  for (const passo of passos) await rodar(passo, projeto)
  return saida.trim().split('\n').at(-1) ?? ''
}

const moldes = new Map([...new Set(grupos.map(bancoDe))].map((banco) => [banco, criarMolde(banco)]))
await Promise.all(moldes.values())

const fila = [...grupos]
const falhas: string[] = []
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let paginas = fila.shift(); paginas; paginas = fila.shift()) {
      const nome = paginas.length > 1 ? 'tutorial, do 1 ao 8' : paginas[0]
      try {
        console.log(`ok      ${nome}: ${await provar(paginas)}`)
      } catch (erro) {
        falhas.push(`${nome}`)
        console.log(`FALHOU  ${nome}: ${erro instanceof Error ? erro.message : erro}`)
      }
    }
  }),
)
console.log(falhas.length > 0 ? `\n${falhas.length} falharam: ${falhas.join(', ')}` : `\n${grupos.length} grupos, todos ok`)
process.exit(falhas.length > 0 ? 1 : 0)
