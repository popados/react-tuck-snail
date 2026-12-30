import { CRACK, E, MOSS, RC, RR, TS, WATER } from '@/games/engine/pixels'
import { createWorld } from '@/games/engine/world'
import { THE_LONG_WAY_ROUND } from '@/games/the-long-way-round/game'

// Room-local tile in room (r, c) of the 3 x 3 map.
const at = (w, r, c, x, y) => w.T(c * RC + x, r * RR + y)

describe('The long way round', () => {
  it('lays the crow map out as a 3 x 3 winding route', () => {
    const { map } = THE_LONG_WAY_ROUND
    const w = createWorld(map)
    expect([w.tw, w.th]).toEqual([135, 120])
    expect(map.rooms).toHaveLength(9)
    // starts bottom left (A3), the crow is top right (C1)
    expect(w.roomIndex(Math.floor(w.start.x / TS), Math.floor(w.start.y / TS) - 1)).toBe(6)
    expect(w.crows).toHaveLength(1)
    expect(w.roomIndex(Math.floor(w.crows[0].x / TS), Math.floor(w.crows[0].y / TS))).toBe(2)
    // one trick per part of the route, and the shell waits for the crow
    expect(w.pickups.map((p) => p.k)).toEqual([
      'grip',
      'vial',
      'hook',
      'cap',
      'heart',
      'lore',
      'shell',
    ])
    expect(w.pickups.find((p) => p.k === map.goal).hidden).toBe(true)
    // the roll works from the start; the acorn in C3's back left corner is the grappling hook
    expect(map.abilities.roll).toBe(true)
    const hook = w.pickups.find((p) => p.k === 'hook')
    expect(w.roomIndex(Math.floor(hook.x / TS), Math.floor(hook.y / TS))).toBe(8)
    expect([Math.floor(hook.x / TS) - 2 * RC, Math.floor(hook.y / TS) - 2 * RR]).toEqual([3, 33])

    // A3 → B3 and B3 → C3 are open doorways
    expect(at(w, 2, 0, 44, 31)).toBe(E)
    expect(at(w, 2, 1, 0, 31)).toBe(E)
    expect(at(w, 2, 1, 44, 11)).toBe(E)
    expect(at(w, 2, 2, 0, 11)).toBe(E)
    // the moss wall climbs unbroken from C3 up into C2
    for (let y = 0; y < 34; y++) expect(at(w, 2, 2, 41, y)).toBe(MOSS)
    for (let y = 28; y < RR; y++) expect(at(w, 1, 2, 41, y)).toBe(MOSS)
    // cracked walls into A2 and into C1
    expect(at(w, 1, 1, 0, 31)).toBe(CRACK)
    expect(at(w, 0, 1, 44, 9)).toBe(CRACK)
    // water runs from the barrel in A2 up into the gutter in A1
    for (let y = 0; y < 12; y++) expect(at(w, 1, 0, 6, y)).toBe(WATER)
    for (let y = 30; y < RR; y++) expect(at(w, 0, 0, 6, y)).toBe(WATER)
    // the barrel has a gap at the bottom, so it can't trap Pip
    expect(at(w, 1, 0, 11, 33)).toBe(E)
  })
})
