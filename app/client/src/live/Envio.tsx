'use client'
import { Live, useLiveChunkedUpload } from '@/core/client'
import { LiveEnvio } from '@server/live/LiveEnvio'
import { createT } from '../framework/translate'
import type { TextsOf } from '../messages'

export function Envio({ textos }: { textos: TextsOf<'demos'> }) {
  const t = createT(textos)
  const live = Live.use(LiveEnvio, { persistState: false })
  const { uploading, uploadFile } = useLiveChunkedUpload(live)
  const { progresso, endereco, erro } = live.$state
  return (
    <div className="ficha">
      <label>
        {t('escolhaImagem')}
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          disabled={!live.$ready || uploading}
          onChange={({ target }) => {
            const arquivo = target.files?.[0]
            if (arquivo) void uploadFile(arquivo).catch(() => {})
          }}
        />
      </label>
      <progress value={progresso} max={100} aria-label={t('progresso')} />
      {endereco && <img src={endereco} alt={t('imagemEnviada')} width={96} />}
      {erro && <p role="alert">{t('envioRecusado')}</p>}
    </div>
  )
}
