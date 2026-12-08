import { klTime, skyAt, sunAt, sunPath } from './sky'

const deg = (r: number) => (r * 180) / Math.PI
const at = (iso: string) => new Date(iso)

describe('the sun over Kuala Lumpur', () => {
  it('is near the zenith around solar noon (about 1:10 pm local) and down at midnight', () => {
    const noon = sunAt(at('2026-03-21T05:10:00Z')) // 1:10 pm in KL, near the equinox
    expect(deg(noon.alt)).toBeGreaterThan(80)
    expect(deg(sunAt(at('2026-03-21T16:00:00Z')).alt)).toBeLessThan(-60) // midnight in KL
  })

  it('rises in the east and sets in the west', () => {
    const morning = sunAt(at('2026-06-21T00:30:00Z')) // 8:30 am
    const evening = sunAt(at('2026-06-21T11:00:00Z')) // 7 pm
    expect(deg(morning.alt)).toBeGreaterThan(0)
    expect(deg(morning.az)).toBeGreaterThan(45); expect(deg(morning.az)).toBeLessThan(90) // north of east in June
    expect(deg(evening.az)).toBeGreaterThan(270); expect(deg(evening.az)).toBeLessThan(315)
  })

  it('makes day, golden hour and night', () => {
    const noon = skyAt(at('2026-12-09T05:00:00Z'))
    expect(noon.night).toBe(false); expect(noon.day).toBe(1); expect(noon.warm).toBeLessThan(0.05)
    const golden = skyAt(at('2026-12-09T10:30:00Z')) // 6:30 pm, the sun low in the west
    expect(golden.night).toBe(false); expect(golden.warm).toBeGreaterThan(0.4)
    const night = skyAt(at('2026-12-09T15:00:00Z'))
    expect(night.night).toBe(true); expect(night.day).toBe(0)
    expect(night.clock).toBe('11:00 pm')
  })

  it('reads a preview time in Kuala Lumpur', () => {
    const d = klTime('21:30', at('2026-12-09T01:00:00Z'))!
    expect(d.toISOString()).toBe('2026-12-09T13:30:00.000Z')
    expect(klTime('nonsense')).toBeNull()
  })

  it("draws today's sun path: up around 7 am, down around 7 pm, the hours marked, the same path all day", () => {
    const path = sunPath(at('2026-12-09T05:00:00Z'))
    const hours = path.filter((p) => p.hour !== undefined).map((p) => p.hour)
    expect(hours[0]).toBe(8); expect(hours.at(-1)).toBe(19) // up just after 7, down just after 7 pm (KL, December)
    expect(path.every((p) => p.alt > 0)).toBe(true)
    expect(sunPath(at('2026-12-08T23:00:00Z'))).toEqual(path) // 7 am and 1 pm the same KL day: one path
    expect(skyAt(at('2026-12-09T15:00:00Z')).path).toEqual(path) // and at night it still shows the day's arc
  })
})
