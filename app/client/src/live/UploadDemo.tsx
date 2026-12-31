'use client'
import { Live } from '@/core/client'
import { LiveUpload } from '@server/live/LiveUpload'
import { LiveUploadWidget } from '../components/LiveUploadWidget'

export function UploadDemo() {
  const live = Live.use(LiveUpload, { persistState: false })
  return (
    <div className="flex flex-col gap-4 max-w-xl w-full mx-auto">
      <LiveUploadWidget live={live} description="Imagens de até 2 MB, apagadas em dez minutos." />
    </div>
  )
}
