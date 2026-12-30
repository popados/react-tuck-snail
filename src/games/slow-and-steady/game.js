import { room } from '@/games/engine/world'
import { CRACK, E, GROUND, BARK, MOSS, RC, RR, STONE, THORN, TS } from '@/games/engine/pixels'

// Slow & Steady: the original prototype (images/html_mockups/Slow-Steady-Prototype.html).
// Three rooms in a row, each 45 x 40 tiles (1440 x 1280 px on screen), seen
// through the shared 900 x 700 viewport.
export const SLOW_AND_STEADY = {
  slug: 'slow-and-steady',
  title: 'Slow & Steady',
  card: 'a little pixel garden to crawl through. find the golden acorn, at your own pace.',
  page: 'a little pixel garden. take it slow. the game waits whenever you pause.',
  thumb: '/games/slow-and-steady-thumb.png',
  winTitle: 'Acorn found',
  map: {
    id: 'garden',
    name: 'the garden',
    intro:
      'pip has lost the golden acorn somewhere in the garden. crawl through three rooms, earn slime grip, and spin through anything in the way.',
    cols: 3,
    rows: 1,
    goal: 'acorn',
    abilities: { roll: true },
    tricks: [],
    moonbeams: true,
    rooms: [
      { label: '1', name: 'The flowerpot', theme: 0, amb: 0.92, blurb: 'teaches hop and spin' },
      { label: '2', name: 'Moss shrine', theme: 1, amb: 0.34, blurb: 'earn slime grip' },
      { label: '3', name: 'Root hollow', theme: 2, amb: 0.5, blurb: 'find the acorn' },
    ],
    build: buildGarden,
  },
}

function buildGarden(w) {
  const [r0, r1, r2] = [0, 1, 2].map((i) => room(w, i))
  const world = r0 // world-wide rects use room 0's (zero) offset
  world.rect(0, 0, w.tw, 2, GROUND)
  world.rect(0, 38, w.tw, 2, GROUND)
  world.rect(0, 0, 2, RR, GROUND)
  world.rect(w.tw - 2, 0, 2, RR, GROUND)
  world.rect(43, 0, 4, RR, GROUND)
  world.rect(88, 0, 4, RR, GROUND)
  world.rect(43, 30, 4, 4, E)
  world.rect(88, 8, 4, 4, E)
  w.start = { x: 9 * TS + 8, y: 26 * TS }

  // 1 · the flowerpot
  r0.rect(2, 34, 41, 4, GROUND)
  r0.rect(5, 27, 10, 7, STONE)
  r0.rect(4, 26, 12, 1, STONE)
  r0.rect(22, 33, 3, 1, THORN)
  r0.rect(38, 2, 2, 32, CRACK)
  r0.plat(17, 28, 5)
  r0.plat(24, 26, 5)
  r0.plat(31, 24, 5)
  r0.dew([6, 25], [18, 27], [25, 25], [32, 23], [30, 33], [41, 33])
  r0.ant(30, 33)
  r0.save(17, 33)
  r0.sign(12, 25, 'arrows to crawl · space to hop, hold it to hop higher')
  r0.sign(35, 33, 'cracked wall ahead. press x to spin through it')

  // 2 · moss shrine
  r1.rect(2, 34, 41, 4, GROUND)
  r1.rect(18, 32, 9, 2, STONE)
  r1.rect(10, 16, 2, 15, MOSS)
  r1.rect(38, 12, 5, 22, GROUND)
  r1.rect(38, 12, 1, 22, MOSS)
  r1.rect(30, 33, 7, 1, THORN)
  r1.plat(27, 30, 3)
  r1.plat(31, 28, 5)
  r1.dew([10, 15], [11, 15], [28, 29], [33, 27], [40, 11], [22, 27], [4, 25])
  r1.ant(5, 33)
  r1.save(14, 33)
  r1.pickupAt('grip', (RC + 22) * TS + 8, 32 * TS - 12)
  r1.sign(7, 33, 'something glows on the shrine')
  ;[
    [4, 29],
    [20, 8],
    [30, 5],
    [15, 24],
    [34, 18],
    [25, 14],
    [6, 10],
  ].forEach(([x, y]) => r1.crystal(x, y))

  // 3 · root hollow
  r2.rect(2, 34, 41, 4, GROUND)
  r2.rect(2, 12, 8, 2, BARK)
  r2.rect(13, 33, 10, 1, THORN)
  r2.rect(30, 16, 2, 15, MOSS)
  r2.rect(32, 14, 9, 2, BARK)
  r2.rect(36, 24, 7, 2, BARK)
  r2.rect(36, 26, 2, 8, CRACK)
  r2.plat(12, 16, 6)
  r2.plat(20, 20, 6)
  r2.plat(10, 24, 6)
  r2.plat(20, 28, 7)
  r2.dew([14, 15], [22, 19], [12, 23], [24, 27], [34, 13], [27, 33])
  r2.ant(26, 33)
  r2.ant(23, 27)
  r2.save(5, 11)
  r2.pickupAt('heart', (2 * RC + 38) * TS + 8, 13 * TS + 8)
  r2.pickupAt('acorn', (2 * RC + 40) * TS + 8, 34 * TS - 9)
  r2.sign(8, 11, 'the golden acorn is somewhere below')
  ;[
    [3, 33],
    [28, 33],
    [40, 13],
    [9, 33],
    [33, 13],
  ].forEach(([x, y]) => r2.mushroom(x, y))
}
