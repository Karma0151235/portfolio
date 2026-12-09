import { Composition, staticFile } from 'remotion'
import { Tour, type TourProps } from './Tour'
import { CROSSFADE } from './captions'
import { totalFrames } from './timeline'

export const Root = () => (
  <Composition
    id="Tour"
    component={Tour}
    width={1920}
    height={1080}
    fps={30}
    durationInFrames={1}
    defaultProps={{ scenes: [] } as TourProps}
    calculateMetadata={async () => {
      const r = await fetch(staticFile('frames/manifest.json'))
      if (!r.ok) throw new Error('Run pnpm capture first: no frames in video/public/frames')
      const { scenes } = (await r.json()) as TourProps
      return { durationInFrames: totalFrames(scenes, CROSSFADE), props: { scenes } }
    }}
  />
)
