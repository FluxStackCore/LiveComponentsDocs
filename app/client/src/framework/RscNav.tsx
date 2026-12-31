import { SiteHeader } from '../components/SiteHeader'

export function RscNav({ active }: { active: string; lang?: string | undefined }) {
  return <SiteHeader active={active} />
}
