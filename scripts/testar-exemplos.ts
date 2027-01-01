/**
 * Copia para um projeto de verdade o que as páginas mandam escrever, na ordem em que mandam.
 *
 *   bun scripts/testar-exemplos.ts <pasta do projeto> <página> [<página>...]
 *   bun scripts/testar-exemplos.ts C:/tmp/plateia tutorial/1-projeto en:comece-aqui
 *
 * Opções: --idioma en usa as páginas em inglês, o mesmo que pôr `en:` em cada uma; --listar mostra os comandos;
 * --comandos roda os que não são `sozinho` nem ficam no ar (`bun run dev`).
 * Falha se um bloco de código não diz de que arquivo é, ou se uma mudança não encontra as linhas que troca.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { lerBlocos, lerMudanca, type Linha } from '../app/client/src/docs/blocos'
import { lerIdioma, lerNome } from './idioma'

const { idioma: idiomaPadrao, resto } = lerIdioma(process.argv.slice(2))
const opcoes = resto.filter((parte) => parte.startsWith('--'))
const [pasta = '', ...paginas] = resto.filter((parte) => !parte.startsWith('--'))
if (!pasta || paginas.length === 0) throw new Error('uso: testar-exemplos.ts <projeto> <página>...')
const projeto = resolve(pasta)

const COM_ARQUIVO = ['ts', 'tsx', 'css', 'json', 'sql']
const FICA_NO_AR = /^(cd |bun run (dev|start)|bunx create-fluxstack)/

/** Rodando por `bun test` ou pelo build do site, estas variáveis seriam as dele, e não as do projeto. */
const { NODE_ENV: _deste, ...AMBIENTE } = process.env

const ler = (arquivo: string) => readFileSync(join(projeto, arquivo), 'utf8').replaceAll('\r\n', '\n')

/** Troca cada trecho do bloco; uma linha `...` separa trechos distantes. */
function mudar(texto: string, linhas: Linha[], onde: string): string {
  const trechos: Linha[][] = [[]]
  for (const linha of linhas) {
    if (linha.tipo === 'igual' && linha.texto.trim() === '...') trechos.push([])
    else trechos.at(-1)?.push(linha)
  }
  return trechos.reduce((atual, trecho) => {
    const junta = (fora: Linha['tipo']) =>
      trecho.flatMap(({ tipo, texto: linha }) => (tipo === fora ? [] : [linha])).join('\n')
    const [antes, depois] = [junta('mais'), junta('menos')]
    const vezes = `\n${atual}\n`.split(`\n${antes}\n`).length - 1
    if (vezes !== 1) throw new Error(`${onde}: o trecho aparece ${vezes} vezes no arquivo:\n${antes}`)
    return `\n${atual}\n`.replace(`\n${antes}\n`, () => `\n${depois}\n`).slice(1, -1)
  }, texto)
}

/** Cada migração tem o seu número: repetir um que o projeto já traz deixa a ordem por conta do alfabeto. */
function conferirNumero(destino: string, onde: string) {
  const nome = basename(destino)
  const numero = /^\d+_/.exec(nome)?.[0]
  if (!numero || basename(dirname(destino)) !== 'migrations') return
  const igual = readdirSync(dirname(destino)).find((outro) => outro !== nome && outro.startsWith(numero))
  if (igual) throw new Error(`${onde}: o projeto já tem ${igual}, com o mesmo número`)
}

let arquivos = 0
for (const pagina of paginas) {
  const { slug, idioma } = lerNome(pagina, idiomaPadrao)
  const markdown = readFileSync(join(import.meta.dir, '..', 'conteudo', idioma, `${slug}.md`), 'utf8')
  const vistos = new Set<string>()
  for (const { lang, arquivo, opcoes: marcas, codigo } of lerBlocos(markdown)) {
    const onde = `${pagina} → ${arquivo ?? lang}`
    if (lang === 'bash') {
      for (const comando of codigo.split('\n').map((linha) => linha.replace(/\s+#.*$/, '').trim())) {
        if (!comando || comando.startsWith('#')) continue
        const roda = opcoes.includes('--comandos') && !marcas.includes('sozinho') && !FICA_NO_AR.test(comando)
        if (opcoes.includes('--listar') || roda) console.log(`  $ ${comando}`)
        if (!roda) continue
        const { exitCode, stdout, stderr } = Bun.spawnSync(['bash', '-c', comando], { cwd: projeto, env: AMBIENTE })
        if (exitCode !== 0) throw new Error(`${pagina}: "${comando}" saiu com ${exitCode}\n${stdout}\n${stderr}`)
      }
      continue
    }
    if (marcas.includes('trecho')) {
      // Um pedaço repetido para explicar: cada linha tem de existir num arquivo já mostrado na página.
      const tudo = [...vistos].map(ler).join('\n').split('\n').map((linha) => linha.trim())
      const faltam = codigo.split('\n').filter((linha) => linha.trim() && !tudo.includes(linha.trim()))
      if (faltam.length > 0) throw new Error(`${onde}: linhas que não estão em nenhum arquivo da página:\n${faltam.join('\n')}`)
      continue
    }
    if (!arquivo) {
      if (COM_ARQUIVO.includes(lang)) throw new Error(`${onde}: falta o caminho do arquivo\n${codigo}`)
      continue
    }
    // dockerfile e yaml com caminho também são arquivos do projeto
    if (!COM_ARQUIVO.includes(lang) && !['dockerfile', 'yaml'].includes(lang)) continue
    const destino = join(projeto, arquivo)
    if (marcas.includes('mudar')) {
      if (!existsSync(destino)) throw new Error(`${onde}: o arquivo não existe no projeto`)
      writeFileSync(destino, mudar(ler(arquivo), lerMudanca(codigo), onde))
    } else {
      mkdirSync(dirname(destino), { recursive: true })
      conferirNumero(destino, onde)
      writeFileSync(destino, `${codigo}\n`)
    }
    vistos.add(arquivo)
    arquivos++
  }
}
console.log(`${paginas.length} página(s), ${arquivos} arquivo(s) escritos em ${projeto}`)
