import { TS } from '@/games/engine/pixels'
import { createWorld } from '@/games/engine/world'
import { SLOW_AND_STEADY } from '@/games/slow-and-steady/game'

describe('Slow & Steady', () => {
  it('keeps the garden as it was: 3 rooms across, start in the flowerpot', () => {
    const { map } = SLOW_AND_STEADY
    const w = createWorld(map)
    expect([w.tw, w.th]).toEqual([135, 40])
    expect(map.rooms).toHaveLength(3)
    expect(w.start).toEqual({ x: 9 * TS + 8, y: 26 * TS })
    expect(w.pickups.map((p) => p.k)).toEqual(['grip', 'heart', 'acorn'])
    expect(w.crows).toHaveLength(0)
  })
})
