// Os nomes das notas, na escrita que todo programa de música usa.
export const TONS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'] as const
const PRETAS = new Set([1, 3, 6, 8, 10])

export const ehPreta = (n: number) => PRETAS.has(n % 12)
export const nomeDaNota = (n: number) => `${TONS[n % 12]}${Math.floor(n / 12) - 1}`
