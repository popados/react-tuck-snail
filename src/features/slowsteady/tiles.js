import {
  BARK,
  BARKR,
  CAVE,
  clamp,
  CRACK,
  dith,
  E,
  GLOW,
  GR,
  GROUND,
  h2,
  isSolid,
  mix,
  MOSS,
  MOSSR,
  OVC,
  PLAT,
  PLR,
  rgb,
  roomOf,
  RR,
  SKY,
  SOIL,
  STN,
  STONE,
  THORN,
  THR,
  TOP,
  TS,
  WC,
} from '@/features/slowsteady/pixels'

// The painted layers: a background per room (night sky, brick shrine, roots in
// soil), the tile layer (repainted around a tile when it breaks), and the
// one-pixel-per-tile world map.

function bgPx(wx, wy) {
  const room = wx < 720 ? 0 : wx < 1440 ? 1 : 2
  const lx = wx - room * 720
  if (room === 0) {
    const hA = 430 - 30 * Math.sin(lx * 0.012) - 14 * Math.sin(lx * 0.033 + 1)
    const hB = 500 - 20 * Math.sin(lx * 0.02 + 2) - 8 * Math.sin(lx * 0.07)
    if (wy > hB) return wy < hB + 1.5 ? '#2a5c44' : '#163a30'
    if (wy > hA) return wy < hA + 1.5 ? '#2b4763' : '#1d2f45'
    const gl = 1 - Math.hypot(lx - 560, wy - 80) / 52
    if (gl > 0.12) return dith(GLOW, gl * 1.3, wx, wy)
    if (h2(wx, wy) % 997 === 0) return '#c8d8ff'
    return dith(SKY, wy / 520, wx, wy)
  }
  if (room === 1) {
    const row = Math.floor(wy / 16)
    const bx = Math.floor((lx + (row & 1) * 12) / 24)
    if (wy % 16 === 0 || (lx + (row & 1) * 12) % 24 === 0) return CAVE[0]
    let l = 0.3 + (h2(bx, row) % 7) * 0.04 + ((h2(wx, wy) % 100) / 100 - 0.5) * 0.12
    if (wy < 70 + 16 * Math.sin(lx * 0.09)) l *= 0.7
    if (
      h2(bx * 3, row * 5) % 19 === 0 &&
      lx % 24 > 8 &&
      lx % 24 < 16 &&
      wy % 16 > 5 &&
      wy % 16 < 11
    )
      return '#123a36'
    return dith(CAVE, l, wx, wy)
  }
  for (let k = 0; k < 6; k++) {
    const rx = k * 130 + 40 + 12 * Math.sin(wy * 0.03 + k * 2)
    if (Math.abs(lx - rx) < 3.5) return dith(SOIL, 0.75 - ((lx - rx) / 3.5) * 0.35, wx, wy)
  }
  return dith(
    SOIL,
    0.35 + 0.1 * Math.sin(lx * 0.05 + wy * 0.03) + ((h2(wx, wy) % 100) / 100 - 0.5) * 0.12,
    wx,
    wy,
  )
}

export function paintBackground(cv) {
  const c = cv.getContext('2d')
  const img = c.createImageData(cv.width, cv.height)
  const d = img.data
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < cv.width; x++) {
      const [r, g, b] = rgb(bgPx(x, y))
      const i = (y * cv.width + x) * 4
      d[i] = r
      d[i + 1] = g
      d[i + 2] = b
      d[i + 3] = 255
    }
  c.putImageData(img, 0, 0)
}

function tilePx({ T }, tx, ty, lx, ly) {
  const wx = tx * TS + lx
  const wy = ty * TS + ly
  const t = T(tx, ty)
  const room = roomOf(tx)
  if (t === E) {
    // grass tufts on top of the ground below
    const b = T(tx, ty + 1)
    if ((b === GROUND || b === MOSS) && ly >= 11) {
      const hh = h2(wx, 7) % 11
      const bh = hh < 4 ? hh + 1 : hh === 9 ? 5 : 0
      if (15 - ly < bh) return TOP[room][15 - ly < 2 ? 2 : 3]
    }
    return null
  }
  if (t === THORN) {
    const u = lx % 5
    const sp = Math.floor(lx / 5)
    const tip = 5 + (h2(tx * 3 + sp, ty) % 3)
    if (ly < tip) return null
    const half = (ly - tip) * 0.32
    if (Math.abs(u - 2) > half + 0.2) return ly === 15 ? THR[0] : null
    return dith(THR, 0.75 - (ly - tip) * 0.05 + (u < 2 ? 0.15 : -0.1), wx, wy)
  }
  if (t === PLAT) {
    if (ly >= 6) {
      if (room === 0 && ly < 9 && lx % 6 === 2 && ly - 6 < h2(wx, 3) % 3) return '#2f6b34'
      return null
    }
    let l = ly === 0 ? 0.95 : ly === 5 ? 0.08 : 0.55 + ((h2(wx, wy) % 3) - 1) * 0.08
    if (room === 0 && ly === 2 && lx % 4) l += 0.1
    if (T(tx - 1, ty) !== PLAT && lx === 0) l = 0.15
    if (T(tx + 1, ty) !== PLAT && lx === 15) l = 0.15
    return dith(PLR[room], l, wx, wy)
  }
  let ramp = t === MOSS ? MOSSR : t === BARK ? BARKR : t === STONE ? STN[room] : GR[room]
  const aU = !isSolid(T(tx, ty - 1))
  const aD = !isSolid(T(tx, ty + 1))
  const aL = !isSolid(T(tx - 1, ty))
  const aR = !isSolid(T(tx + 1, ty))
  const n = (h2(wx, wy) % 1000) / 1000
  let l = 0.5 + (n - 0.5) * 0.22
  if (t === GROUND) {
    if (room === 0) {
      l += 0.08 * Math.sin(wx * 0.4 + Math.sin(wy * 0.5) * 2)
      if (h2(wx >> 1, wy >> 1) % 41 === 0) l = 0.9
    } else if (room === 1) {
      const row = wy >> 3
      if (wy % 8 === 0 || (wx + (row & 1) * 8) % 16 === 0) l = 0.18
      else l += ((h2((wx + (row & 1) * 8) >> 4, row) % 5) - 2) * 0.05
    } else {
      l += 0.1 * Math.sin(wx * 0.25 + wy * 0.15)
      if (h2(wx >> 1, wy >> 1) % 53 === 0) l = 0.85
    }
  } else if (t === BARK)
    l = 0.45 + 0.18 * Math.sin(wx * 0.9 + Math.sin(wy * 0.25) * 2.5) + (n - 0.5) * 0.1
  else if (t === MOSS) l = 0.38 + (h2(wx >> 1, wy >> 1) % 4) * 0.13
  else if (t === STONE) {
    if (room === 0) {
      if (wy % 16 === 0) l = 0.3
      l += 0.06
    } else if (wx % 8 === 0 || wy % 8 === 0) l = 0.25
  } else if (t === CRACK) {
    ramp = GR[room]
    l += 0.14
    const c1 = Math.abs(lx - (4 + ly * 0.5)) < 0.7 && ly < 12
    const c2 = Math.abs(ly - (8 + (lx - 8) * 0.45)) < 0.7 && lx > 6
    const c3 = Math.abs(lx - 11) < 0.6 && ly > 9
    if (c1 || c2 || c3) l = 0.02
    else if (lx === 0 || ly === 0) l = 0.3
    else if (lx === 15 || ly === 15) l = 0.12
    l += 0.06
    return dith(
      ramp.map((c) => mix(c, '#e0b070', 0.22)),
      l,
      wx,
      wy,
    )
  }
  if (!aU) l *= isSolid(T(tx, ty - 2)) ? 0.72 : 0.86
  if (aU && ly < 4) {
    if (t === GROUND || t === MOSS) {
      const top = t === MOSS ? ['#2f7038', '#4f9a44', '#7cc85a', '#b0ef7a'] : TOP[room]
      if (ly === 0) return top[3]
      if (ly === 1) return top[2]
      if (ly === 2) return top[1]
      return h2(wx, wy) & 1 ? top[0] : dith(ramp, l, wx, wy)
    }
    if (ly === 0) l = 0.95
    else if (ly === 1) l += 0.15
  }
  if (aD && ly === 15) l = 0.05
  else if (aD && ly === 14) l *= 0.7
  if (aL && lx === 0) l += 0.15
  if (aR && lx === 15) l *= 0.55
  if (t === MOSS && ((aL && lx < 2) || (aR && lx > 13)) && h2(wx, ty) % 3 === 0) l += 0.2
  return dith(ramp, l, wx, wy)
}

// Repaints the tiles in [tx0..tx1] x [ty0..ty1] into the tile layer.
export function paintTiles(world, layer, tx0, ty0, tx1, ty1) {
  tx0 = clamp(tx0, 0, WC - 1)
  tx1 = clamp(tx1, 0, WC - 1)
  ty0 = clamp(ty0, 0, RR - 1)
  ty1 = clamp(ty1, 0, RR - 1)
  const d = layer.img.data
  const W = layer.cv.width
  for (let ty = ty0; ty <= ty1; ty++)
    for (let tx = tx0; tx <= tx1; tx++)
      for (let ly = 0; ly < TS; ly++)
        for (let lx = 0; lx < TS; lx++) {
          const c = tilePx(world, tx, ty, lx, ly)
          const i = ((ty * TS + ly) * W + tx * TS + lx) * 4
          if (!c) {
            d[i + 3] = 0
            continue
          }
          const [r, g, b] = rgb(c)
          d[i] = r
          d[i + 1] = g
          d[i + 2] = b
          d[i + 3] = 255
        }
  layer.ctx.putImageData(
    layer.img,
    0,
    0,
    tx0 * TS,
    ty0 * TS,
    (tx1 - tx0 + 1) * TS,
    (ty1 - ty0 + 1) * TS,
  )
}

export const overviewColor = (t, tx) => {
  const v = OVC[t]
  return Array.isArray(v) ? v[roomOf(tx)] : v
}

export function paintOverview({ T }, cv) {
  const c = cv.getContext('2d')
  for (let y = 0; y < RR; y++)
    for (let x = 0; x < WC; x++) {
      c.fillStyle = overviewColor(T(x, y), x)
      c.fillRect(x, y, 1, 1)
    }
}
