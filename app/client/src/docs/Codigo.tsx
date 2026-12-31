// Bloco de código: nome do arquivo, cores e botão de copiar. Server component; só o botão tem JavaScript.
import { getT } from '../messages'
import { linhasNovas, lerInfo, lerMudanca, type Linha } from './blocos'
import { Copiar } from './Copiar'
import { destacar } from './destaque'

const NOMES: Record<string, string> = { bash: 'terminal', env: '.env', text: '', ts: '', tsx: '' }

export function Codigo({ info = '', codigo }: { info?: string | undefined; codigo: string }) {
  const t = getT('docs')
  const { lang, arquivo, opcoes } = lerInfo(info)
  const muda = opcoes.includes('mudar')
  const linhas: Linha[] = muda
    ? lerMudanca(codigo)
    : codigo.split('\n').map((texto) => ({ tipo: 'igual', texto }))
  const cores = destacar(linhas.map(({ texto }) => texto).join('\n'), lang)
  return (
    <figure className="codigo">
      <figcaption>
        <span className="codigo-nome">
          {arquivo ?? NOMES[lang] ?? lang}
          {muda && <em> {t('mudancas')}</em>}
        </span>
        <Copiar codigo={muda ? linhasNovas(linhas) : codigo} copiar={t('copiar')} copiado={t('copiado')} />
      </figcaption>
      {/* Rola na horizontal: precisa aceitar o foco do teclado. */}
      <pre tabIndex={0}>
        <code>
          {cores.map((pedacos, i) => (
            <span key={i} className="linha" data-muda={linhas[i]?.tipo === 'igual' ? undefined : linhas[i]?.tipo}>
              {pedacos.map(({ content, color }, j) => (
                <span key={j} style={color === 'var(--codigo-foreground)' ? undefined : { color }}>
                  {content}
                </span>
              ))}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}
