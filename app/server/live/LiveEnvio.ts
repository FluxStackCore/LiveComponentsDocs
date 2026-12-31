import { LiveComponent } from '@core/types/types'

export class LiveEnvio extends LiveComponent<typeof LiveEnvio.defaultState> {
  static componentName = 'LiveEnvio'
  static upload = { maxSize: 2 * 1024 * 1024, types: ['image/png', 'image/jpeg', 'image/webp'] }
  static updatableFields = [] as const
  static defaultState = { progresso: 0, endereco: '', erro: '' }

  // O cliente de upload chama estas cinco, nesta ordem.
  static publicActions = ['startUpload', 'updateProgress', 'completeUpload', 'failUpload', 'reset'] as const

  async startUpload(_arquivo: { fileName: string; fileSize: number; fileType: string }) {
    this.setState({ progresso: 0, endereco: '', erro: '' })
  }

  async updateProgress({ progress }: { progress: number; bytesUploaded: number; totalBytes: number }) {
    this.state.progresso = Math.min(100, Math.max(0, Number(progress) || 0))
  }

  async completeUpload({ fileUrl }: { fileUrl: string }) {
    this.setState({ progresso: 100, endereco: fileUrl })
  }

  async failUpload({ error }: { error: string }) {
    this.state.erro = error
  }

  async reset() {
    this.setState({ progresso: 0, endereco: '', erro: '' })
  }
}
