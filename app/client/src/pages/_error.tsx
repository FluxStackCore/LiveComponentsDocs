'use client'
import type { ErrorPageProps } from '../framework/routes'

const TEXTOS = {
  'pt-BR': { titulo: 'Algo deu errado', codigo: 'Código', tentar: 'Tentar de novo' },
  en: { titulo: 'Something went wrong', codigo: 'Code', tentar: 'Try again' },
}

export default function Erro({ error, reset, lang }: ErrorPageProps) {
  const t = TEXTOS[lang === 'en' ? 'en' : 'pt-BR']
  return (
    <div className="vazia">
      <h1>{t.titulo}</h1>
      {error.digest && (
        <p>
          {t.codigo}: <code>{error.digest}</code>
        </p>
      )}
      <button type="button" className="botao" onClick={reset}>
        {t.tentar}
      </button>
    </div>
  )
}
