// Markdown vira componentes React, sem HTML solto: links navegam sem recarregar e o código ganha cor.
//
// Além do Markdown comum:
//   > [!NOTA] ...  e  > [!ATENCAO] ...    quadro de aviso
//   [demo:cursores]                       demonstração ao vivo (ver Demo.tsx)
import { Fragment, type ReactNode } from 'react'
import { marked, type Token, type Tokens } from 'marked'
import type { Href } from '@core/utils/href'
import { RscLink } from '../framework/RscLink'
import { getT, href } from '../messages'
import { Codigo } from './Codigo'
import { Demo } from './Demo'
import type { Secao } from './leitura'

const AVISO = /^\[!(NOTA|ATENCAO)\]\s*/
const DEMO = /^\[demo:([a-z]+)\]$/

export function Markdown({ texto, secoes }: { texto: string; secoes: Secao[] }) {
  let lidas = 0
  const t = getT('docs')

  const todos = (tokens: Token[] | undefined): ReactNode =>
    tokens?.map((token, i) => <Fragment key={i}>{um(token as Tokens.Generic)}</Fragment>)

  function um(token: Tokens.Generic): ReactNode {
    switch (token.type) {
      case 'space':
      case 'html':
        return null
      case 'heading': {
        const { depth, tokens } = token as Tokens.Heading
        const id = secoes[lidas++]?.id
        const Titulo = depth === 2 ? 'h2' : 'h3'
        return (
          <Titulo id={id}>
            <a href={`#${id}`} className="ancora">
              {todos(tokens)}
            </a>
          </Titulo>
        )
      }
      case 'paragraph': {
        const demo = DEMO.exec(token.raw.trim())?.[1]
        return demo ? <Demo nome={demo} /> : <p>{todos(token.tokens)}</p>
      }
      case 'code':
        return <Codigo info={(token as Tokens.Code).lang} codigo={(token as Tokens.Code).text} />
      case 'list': {
        const { ordered, start, items } = token as Tokens.List
        const itens = items.map((item, i) => <li key={i}>{todos(item.tokens)}</li>)
        return ordered ? <ol start={Number(start) || 1}>{itens}</ol> : <ul>{itens}</ul>
      }
      case 'blockquote': {
        const { text, tokens } = token as Tokens.Blockquote
        const tipo = AVISO.exec(text)?.[1]
        if (!tipo) return <blockquote>{todos(tokens)}</blockquote>
        const nome = tipo === 'NOTA' ? t('nota') : t('atencao')
        return (
          <aside className="aviso" data-tipo={tipo.toLowerCase()} aria-label={nome}>
            <strong className="aviso-nome">{nome}</strong>
            {todos(marked.lexer(text.replace(AVISO, '')))}
          </aside>
        )
      }
      case 'table': {
        const { header, rows } = token as Tokens.Table
        return (
          // A tabela larga rola, e o teclado precisa alcançá-la.
          <div className="tabela" tabIndex={0} role="group" aria-label={t('tabela')}>
            <table>
              <thead>
                <tr>
                  {header.map((celula, i) => (
                    <th key={i} scope="col">
                      {todos(celula.tokens)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((linha, i) => (
                  <tr key={i}>
                    {linha.map((celula, j) => (
                      <td key={j}>{todos(celula.tokens)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      case 'text':
        return token.tokens ? todos(token.tokens) : lerEntidades(token.text)
      case 'escape':
        return token.text
      case 'strong':
        return <strong>{todos(token.tokens)}</strong>
      case 'em':
        return <em>{todos(token.tokens)}</em>
      case 'del':
        return <del>{todos(token.tokens)}</del>
      case 'codespan':
        return <code>{lerEntidades(token.text)}</code>
      case 'br':
        return <br />
      case 'hr':
        return <hr />
      case 'link': {
        const { href: destino, tokens } = token as Tokens.Link
        if (!destino.startsWith('/')) return <a href={destino}>{todos(tokens)}</a>
        // Quem confere estes endereços é tests/conteudo.test.ts.
        return <RscLink href={href(destino as Href)}>{todos(tokens)}</RscLink>
      }
      default:
        throw new Error(`Markdown: não sei mostrar "${token.type}"`)
    }
  }

  return todos(marked.lexer(texto))
}

const ENTIDADES: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
const lerEntidades = (texto: string) => texto.replace(/&(?:amp|lt|gt|quot|#39);/g, (codigo) => ENTIDADES[codigo] ?? codigo)
