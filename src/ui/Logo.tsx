import { LOGOS, type LogoId } from '@/logos'
import { LogoMark, type MarkProps } from './LogoMark'

/** An organisation's logo as outlines only, stroked in its brand colour (a gradient when it has several). Server-rendered: no path data ships to the client. */
export function Logo({ id, ...props }: MarkProps & { id: LogoId }) {
  return <LogoMark logo={LOGOS[id]} {...props} />
}
