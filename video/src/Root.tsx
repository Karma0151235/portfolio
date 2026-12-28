import { Composition, staticFile } from 'remotion'
import { BEAT, FPS, SHOTS } from './edit'
import { Tour, type TourProps } from './Tour'
import { totalFrames } from './timeline'

export const Root = () => (
  <Composition
    id="Tour"
    component={Tour}
    width={1920}
    height={1080}
    fps={FPS}
    durationInFrames={totalFrames(SHOTS, BEAT)}
    defaultProps={{ filmed: {} } as TourProps}
    calculateMetadata={async () => {
      const r = await fetch(staticFile('frames/manifest.json'))
      if (!r.ok) throw new Error('Run pnpm capture first: no frames in video/public/frames')
      return { props: { filmed: await r.json() } }
    }}
  />
)
