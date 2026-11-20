import {
  BARK,
  CRACK,
  E,
  GROUND,
  MOSS,
  PLAT,
  RC,
  RR,
  STONE,
  THORN,
  TS,
  WC,
} from '@/features/slowsteady/pixels'

// The 3 x 1 map: tiles plus everything placed in it (dew, ants, saves,
// pickups, signs and decor). Built fresh for every run.
export function createWorld() {
  const map = new Uint8Array(WC * RR)
  const w = {
    map,
    dews: [],
    ants: [],
    saves: [],
    pickups: [],
    signs: [],
    crystals: [],
    mushrooms: [],
    T: (x, y) => (x < 0 || x >= WC || y < 0 || y >= RR ? GROUND : map[y * WC + x]),
    setT: (x, y, t) => {
      if (x >= 0 && x < WC && y >= 0 && y < RR) map[y * WC + x] = t
    },
  }
  const WR = (x, y, wd, h, t) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + wd; i++) w.setT(i, j, t)
  }
  const R = (r, x, y, wd, h, t) => WR(r * RC + x, y, wd, h, t)
  const P = (r, x, y, wd) => R(r, x, y, wd, 1, PLAT)
  const D = (r, pts) =>
    pts.forEach(([x, y]) =>
      w.dews.push({
        x: (r * RC + x) * TS + 8,
        y: y * TS + 8,
        taken: false,
        ph: Math.random() * 6,
      }),
    )
  const A = (r, x, y) =>
    w.ants.push({
      x: (r * RC + x) * TS,
      y: (y + 1) * TS - 10,
      w: 18,
      h: 10,
      vy: 0,
      dir: 1,
      hp: 2,
      alive: true,
      hurt: 0,
      on: true,
    })
  const SV = (r, x, y) => w.saves.push({ x: (r * RC + x) * TS + 8, y: (y + 1) * TS })
  const SG = (r, x, y, text) => w.signs.push({ x: (r * RC + x) * TS + 8, y: (y + 1) * TS, text })

  WR(0, 0, WC, 2, GROUND)
  WR(0, 38, WC, 2, GROUND)
  WR(0, 0, 2, RR, GROUND)
  WR(WC - 2, 0, 2, RR, GROUND)
  WR(43, 0, 4, RR, GROUND)
  WR(88, 0, 4, RR, GROUND)
  WR(43, 30, 4, 4, E)
  WR(88, 8, 4, 4, E)

  // room 1 · the flowerpot
  R(0, 2, 34, 41, 4, GROUND)
  R(0, 5, 27, 10, 7, STONE)
  R(0, 4, 26, 12, 1, STONE)
  R(0, 22, 33, 3, 1, THORN)
  R(0, 38, 2, 2, 32, CRACK)
  P(0, 17, 28, 5)
  P(0, 24, 26, 5)
  P(0, 31, 24, 5)
  D(0, [
    [6, 25],
    [18, 27],
    [25, 25],
    [32, 23],
    [30, 33],
    [41, 33],
  ])
  A(0, 30, 33)
  SV(0, 17, 33)
  SG(0, 12, 25, 'arrows to crawl · space to hop, hold it to hop higher')
  SG(0, 35, 33, 'cracked wall ahead. press x to spin through it')

  // room 2 · moss shrine
  R(1, 2, 34, 41, 4, GROUND)
  R(1, 18, 32, 9, 2, STONE)
  R(1, 10, 16, 2, 15, MOSS)
  R(1, 38, 12, 5, 22, GROUND)
  R(1, 38, 12, 1, 22, MOSS)
  R(1, 30, 33, 7, 1, THORN)
  P(1, 27, 30, 3)
  P(1, 31, 28, 5)
  D(1, [
    [10, 15],
    [11, 15],
    [28, 29],
    [33, 27],
    [40, 11],
    [22, 27],
    [4, 25],
  ])
  A(1, 5, 33)
  SV(1, 14, 33)
  w.pickups.push({ k: 'grip', x: (RC + 22) * TS + 8, y: 32 * TS - 12, taken: false })
  SG(1, 7, 33, 'something glows on the shrine')
  ;[
    [4, 29],
    [20, 8],
    [30, 5],
    [15, 24],
    [34, 18],
    [25, 14],
    [6, 10],
  ].forEach(([x, y]) => w.crystals.push({ x: (RC + x) * TS + 8, y: y * TS + 8 }))

  // room 3 · root hollow
  R(2, 2, 34, 41, 4, GROUND)
  R(2, 2, 12, 8, 2, BARK)
  R(2, 13, 33, 10, 1, THORN)
  R(2, 30, 16, 2, 15, MOSS)
  R(2, 32, 14, 9, 2, BARK)
  R(2, 36, 24, 7, 2, BARK)
  R(2, 36, 26, 2, 8, CRACK)
  P(2, 12, 16, 6)
  P(2, 20, 20, 6)
  P(2, 10, 24, 6)
  P(2, 20, 28, 7)
  D(2, [
    [14, 15],
    [22, 19],
    [12, 23],
    [24, 27],
    [34, 13],
    [27, 33],
  ])
  A(2, 26, 33)
  A(2, 23, 27)
  SV(2, 5, 11)
  w.pickups.push({ k: 'heart', x: (2 * RC + 38) * TS + 8, y: 13 * TS + 8, taken: false })
  w.pickups.push({ k: 'acorn', x: (2 * RC + 40) * TS + 8, y: 34 * TS - 9, taken: false })
  SG(2, 8, 11, 'the golden acorn is somewhere below')
  ;[
    [3, 33],
    [28, 33],
    [40, 13],
    [9, 33],
    [33, 13],
  ].forEach(([x, y]) => w.mushrooms.push({ x: (2 * RC + x) * TS + 8, y: (y + 1) * TS }))

  return w
}
