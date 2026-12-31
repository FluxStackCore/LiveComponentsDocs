// Os quatro instrumentos, feitos na hora pelo navegador: nenhum arquivo de áudio.
export const TEMPOS = 16
/** Semicolcheia a 96 batidas por minuto. */
export const DURACAO_MS = 60_000 / 96 / 4

function batida(audio: AudioContext, de: number, ate: number, duracao: number, tipo: OscillatorType, volume: number) {
  const agora = audio.currentTime
  const oscilador = audio.createOscillator()
  const ganho = audio.createGain()
  oscilador.type = tipo
  oscilador.frequency.setValueAtTime(de, agora)
  oscilador.frequency.exponentialRampToValueAtTime(ate, agora + duracao)
  ganho.gain.setValueAtTime(volume, agora)
  ganho.gain.exponentialRampToValueAtTime(0.001, agora + duracao)
  oscilador.connect(ganho).connect(audio.destination)
  oscilador.start(agora)
  oscilador.stop(agora + duracao)
}

function chiado(audio: AudioContext, duracao: number, volume: number) {
  const amostras = Math.floor(audio.sampleRate * duracao)
  const memoria = audio.createBuffer(1, amostras, audio.sampleRate)
  const canal = memoria.getChannelData(0)
  for (let i = 0; i < amostras; i++) canal[i] = (Math.random() * 2 - 1) * (1 - i / amostras) ** 3
  const fonte = audio.createBufferSource()
  const ganho = audio.createGain()
  fonte.buffer = memoria
  ganho.gain.value = volume
  fonte.connect(ganho).connect(audio.destination)
  fonte.start()
}

export const INSTRUMENTOS = [
  { nome: 'surdo', tocar: (audio: AudioContext) => batida(audio, 95, 48, 0.4, 'sine', 0.7) },
  { nome: 'caixa', tocar: (audio: AudioContext) => chiado(audio, 0.09, 0.22) },
  { nome: 'tamborim', tocar: (audio: AudioContext) => batida(audio, 820, 560, 0.06, 'triangle', 0.35) },
  { nome: 'agogo', tocar: (audio: AudioContext) => batida(audio, 1180, 1160, 0.16, 'square', 0.06) },
] as const
