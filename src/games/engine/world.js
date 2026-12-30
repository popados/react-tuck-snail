import { clamp, CRACK, E, GROUND, isSolid, PLAT, RC, RR, TS } from '@/games/engine/pixels'

// A map's tiles plus everything placed in it (dew, ants, saves, pickups, signs,
// decor and the crow). Built fresh for every run from the game's map, whose
// build(w) places things room by room with room(w, i).
export function createWorld(meta) {
  const tw = RC * meta.cols
  const th = RR * meta.rows
  const map = new Uint8Array(tw * th)
  const roomIndex = (tx, ty) =>
    clamp(Math.floor(ty / RR), 0, meta.rows - 1) * meta.cols +
    clamp(Math.floor(tx / RC), 0, meta.cols - 1)
  const w = {
    meta,
    tw,
    th,
    map,
    start: null,
    dews: [],
    ants: [],
    saves: [],
    pickups: [],
    signs: [],
    crystals: [],
    mushrooms: [],
    crows: [],
    T: (x, y) => (x < 0 || x >= tw || y < 0 || y >= th ? GROUND : map[y * tw + x]),
    setT: (x, y, t) => {
      if (x >= 0 && x < tw && y >= 0 && y < th) map[y * tw + x] = t
    },
    roomIndex,
    themeAt: (tx, ty) => meta.rooms[roomIndex(tx, ty)].theme,
  }
  meta.build(w)
  return w
}

// Helpers for room i (counted row by row, top left first), in that room's own
// tile coordinates: 0-44 across, 0-39 down, like the mockups.
export function room(w, i) {
  const ox = (i % w.meta.cols) * RC
  const oy = Math.floor(i / w.meta.cols) * RR
  const px = (x) => (ox + x) * TS + 8
  const rect = (x, y, wd, h, t) => {
    for (let j = y; j < y + h; j++) for (let k = x; k < x + wd; k++) w.setT(ox + k, oy + j, t)
  }
  return {
    get: (x, y) => w.T(ox + x, oy + y),
    set: (x, y, t) => w.setT(ox + x, oy + y, t),
    rect,
    plat: (x, y, wd) => rect(x, y, wd, 1, PLAT),
    borders: () => {
      rect(0, 0, RC, 2, GROUND)
      rect(0, RR - 2, RC, 2, GROUND)
      rect(0, 0, 2, RR, GROUND)
      rect(RC - 2, 0, 2, RR, GROUND)
    },
    // y is the row the thing sits in; it stands on row y + 1.
    start: (x, y) => (w.start = { x: px(x), y: (oy + y + 1) * TS }),
    dew: (...pts) =>
      pts.forEach(([x, y]) =>
        w.dews.push({ x: px(x), y: (oy + y) * TS + 8, taken: false, ph: Math.random() * 6 }),
      ),
    ant: (x, y) =>
      w.ants.push({
        x: (ox + x) * TS,
        y: (oy + y + 1) * TS - 10,
        w: 18,
        h: 10,
        vy: 0,
        dir: 1,
        hp: 2,
        alive: true,
        hurt: 0,
        on: true,
      }),
    save: (x, y) => w.saves.push({ x: px(x), y: (oy + y + 1) * TS }),
    sign: (x, y, text) => w.signs.push({ x: px(x), y: (oy + y + 1) * TS, text }),
    pickup: (k, x, y, extra) =>
      w.pickups.push({ k, x: px(x), y: (oy + y) * TS + 8, taken: false, ...extra }),
    pickupAt: (k, x, y) => w.pickups.push({ k, x, y, taken: false }),
    crystal: (x, y) => w.crystals.push({ x: px(x), y: (oy + y) * TS + 8 }),
    mushroom: (x, y) => w.mushrooms.push({ x: px(x), y: (oy + y + 1) * TS }),
    // The crow walks and hops between tiles x0 and x1 on the floor below row y.
    crow: (x, y, x0, x1) =>
      w.crows.push({
        x: (ox + x) * TS,
        y: (oy + y + 1) * TS - 22,
        w: 30,
        h: 22,
        vx: 0,
        vy: 0,
        dir: -1,
        hp: 5,
        alive: true,
        hurt: 0,
        timer: 1.5,
        min: (ox + x0) * TS,
        max: (ox + x1 + 1) * TS,
      }),
    ox,
    oy,
  }
}

// The ways between rooms of a grid map. carveH opens rows at..at+3 between
// side-by-side rooms a and b (with a floor under the gap); lock puts a cracked
// wall on that side ('A' or 'B'). carveV opens columns at..at+4 between room a
// and the room b below it.
export function carveH(a, b, at, lock) {
  for (let y = at; y < at + 4; y++) {
    for (let x = RC - 1; x >= RC - 8 && isSolid(a.get(x, y)); x--) a.set(x, y, E)
    for (let x = 0; x < 8 && isSolid(b.get(x, y)); x++) b.set(x, y, E)
  }
  for (let x = RC - 6; x < RC; x++) if (a.get(x, at + 4) === E) a.set(x, at + 4, GROUND)
  for (let x = 0; x < 6; x++) if (b.get(x, at + 4) === E) b.set(x, at + 4, GROUND)
  for (let y = at; y < at + 4; y++) {
    if (lock === 'A') a.rect(RC - 2, y, 2, 1, CRACK)
    if (lock === 'B') b.rect(0, y, 2, 1, CRACK)
  }
}

export function carveV(a, b, at) {
  for (let x = at; x < at + 5; x++) {
    for (let y = RR - 1; y >= RR - 14 && isSolid(a.get(x, y)); y--) a.set(x, y, E)
    for (let y = 0; y < 14 && isSolid(b.get(x, y)); y++) b.set(x, y, E)
  }
}

export const roomTitle = (room) => `${room.label} · ${room.name}`
