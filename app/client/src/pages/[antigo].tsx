// Os endereços do site anterior levam às páginas novas. Qualquer outro é 404.
import { PAGINAS_ANTIGAS } from '../docs/enderecos-antigos'
import { notFound, redirect } from '../framework/control-flow'
import type { PageProps } from '../framework/routes'
import { href } from '../messages'

export default function EnderecoAntigo({ params }: PageProps<'[antigo]'>): never {
  const destino = Object.hasOwn(PAGINAS_ANTIGAS, params.antigo) ? PAGINAS_ANTIGAS[params.antigo] : undefined
  if (!destino) notFound()
  redirect(href(destino), 308)
}
