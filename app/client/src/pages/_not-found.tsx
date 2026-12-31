import { RscLink } from '../framework/RscLink'
import { getT, href } from '../messages'

export default function NaoEncontrada() {
  const t = getT('site')
  return (
    <div className="vazia">
      <h1>{t('naoEncontrada')}</h1>
      <p>{t('naoEncontradaTexto')}</p>
      <p>
        <RscLink href={href('/busca')}>{getT('busca')('abrir')}</RscLink> ·{' '}
        <RscLink href={href('/')}>{t('voltar')}</RscLink>
      </p>
    </div>
  )
}
