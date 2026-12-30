import { ANT, clamp, dith, EYE, mix, RIM, rgb, SHELL, SKIN } from '@/games/engine/pixels'

// Sprites are painted once into small offscreen canvases: Pip and the ants are
// lit ellipsoids with dithered shading, the rest are hand-placed pixel rows.

const canvas = (w, h) => {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return cv
}

function lumE(ux, uy, cx, cy, rx, ry, L) {
  const nx = (ux - cx) / rx
  const ny = (uy - cy) / ry
  const q = nx * nx + ny * ny
  if (q > 1) return null
  const nz = Math.sqrt(1 - q)
  return { l: (nx * L[0] + ny * L[1] + nz * L[2]) * 0.85 + 0.28, nx, ny }
}
const LV = (() => {
  const v = [-0.55, -0.75, 0.62]
  const m = Math.hypot(...v)
  return v.map((a) => a / m)
})()

// Adds a one-pixel outline in each part's darkest color (and a rim light).
function bake(W, H, buf, rp, rim) {
  const out = buf.slice()
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      if (buf[i]) {
        if (rim && rp[i] !== EYE && (x + 1 >= W || !buf[i + 1])) out[i] = mix(buf[i], RIM, 0.5)
        continue
      }
      const n = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([a, b]) =>
          x + a >= 0 && x + a < W && y + b >= 0 && y + b < H ? rp[(y + b) * W + x + a] : null,
        )
        .find(Boolean)
      if (n) out[i] = n[0]
    }
  const cv = canvas(W, H)
  const c = cv.getContext('2d')
  const img = c.createImageData(W, H)
  out.forEach((col, i) => {
    if (!col) return
    const [r, g, b] = rgb(col)
    img.data[i * 4] = r
    img.data[i * 4 + 1] = g
    img.data[i * 4 + 2] = b
    img.data[i * 4 + 3] = 255
  })
  c.putImageData(img, 0, 0)
  return cv
}

function stalkHit(ux, uy, s, width) {
  const vx = s[2] - s[0]
  const vy = s[3] - s[1]
  const l2 = vx * vx + vy * vy
  const u = clamp(((ux - s[0]) * vx + (uy - s[1]) * vy) / l2, 0, 1)
  const ox = ux - (s[0] + u * vx)
  const oy = uy - (s[1] + u * vy)
  return Math.hypot(ox, oy) <= width ? { ox, oy, vx, vy, l2 } : null
}

function renderPip(p, k) {
  const W = Math.ceil(60 * k)
  const H = Math.ceil(48 * k)
  const buf = new Array(W * H).fill(null)
  const rp = new Array(W * H).fill(null)
  const er = Math.max(6.8, (1.7 / k) ** 2)
  const sw = Math.max(1.45, 0.9 / k)
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ux = (x + 0.5) / k
      const uy = (y + 0.5) / k
      let c = null
      let r = null
      for (const s of p.st || []) {
        const dx = ux - s[2]
        const dy = uy - s[3]
        if (dx * dx + dy * dy <= er) {
          c = dx < -0.2 && dy < -0.2 ? '#ffffff' : EYE[dx + dy > 1 ? 0 : 1]
          r = EYE
          break
        }
      }
      if (!c)
        for (const s of p.st || []) {
          const hit = stalkHit(ux, uy, s, sw)
          if (hit) {
            const side = (hit.ox * -hit.vy + hit.oy * hit.vx) / Math.sqrt(hit.l2) / sw
            c = dith(SKIN, 0.62 - side * 0.3, x, y)
            r = SKIN
            break
          }
        }
      if (!c && p.hd) {
        const e = lumE(ux, uy, ...p.hd, LV)
        if (e) {
          c = dith(SKIN, e.l + 0.05, x, y)
          r = SKIN
        }
      }
      if (!c && p.nk) {
        const e = lumE(ux, uy, ...p.nk, LV)
        if (e) {
          c = dith(SKIN, e.l, x, y)
          r = SKIN
        }
      }
      if (!c && p.sh) {
        const e = lumE(ux, uy, p.sh[0], p.sh[1], p.sh[2], p.sh[2], LV)
        if (e) {
          let l = e.l
          const a = Math.atan2(e.ny, e.nx) + (p.rot || 0)
          const rr = Math.hypot(e.nx, e.ny)
          let v = (a / (2 * Math.PI) + rr * 2.4) % 1
          if (v < 0) v += 1
          if (rr > 0.14 && rr < 0.93) {
            if (v < 0.15) l *= 0.38
            else if (v < 0.25) l += 0.12
          }
          c = dith(SHELL, l, x, y)
          r = SHELL
        }
      }
      if (!c && p.bd) {
        const e = lumE(ux, uy, ...p.bd, LV)
        if (e) {
          let l = e.l * 0.9
          if (e.ny < -0.2 && e.ny > -0.65 && e.nx > -0.6 && e.nx < 0.2) l += 0.18
          c = dith(SKIN, l, x, y)
          r = SKIN
        }
      }
      buf[y * W + x] = c
      rp[y * W + x] = r
    }
  return bake(W, H, buf, rp, true)
}

function renderAnt(k, ph, flash) {
  const W = Math.ceil(26 * k)
  const H = Math.ceil(16 * k)
  const buf = new Array(W * H).fill(null)
  const rp = new Array(W * H).fill(null)
  const parts = [
    [19, 7, 3.6, 3.3],
    [13, 8, 2.8, 2.3],
    [6, 8, 5, 3.9],
  ]
  const legs = ph
    ? [
        [9, 10, 7, 14.5],
        [13, 10, 14, 14.5],
        [16, 10, 17.5, 14.5],
      ]
    : [
        [9, 10, 10.5, 14.5],
        [13, 10, 12, 14.5],
        [16, 10, 15, 14.5],
      ]
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ux = (x + 0.5) / k
      const uy = (y + 0.5) / k
      let c = null
      for (const p of parts) {
        const e = lumE(ux, uy, ...p, LV)
        if (e) {
          c = dith(ANT, e.l, x, y)
          break
        }
      }
      if (!c)
        for (const s of [...legs, [20.5, 4.5, 24, 0.8]]) {
          if (stalkHit(ux, uy, s, (1.05 / k) * 0.7)) {
            c = ANT[1]
            break
          }
        }
      if (c && Math.hypot(ux - 20.6, uy - 6) < 1.2) c = '#ffe8c0'
      if (flash && c) c = '#ffffff'
      buf[y * W + x] = c
      rp[y * W + x] = c ? (flash ? ['#ffd27a'] : ANT) : null
    }
  return bake(W, H, buf, rp, false)
}

function pat(rows, pal) {
  const cv = canvas(rows[0].length, rows.length)
  const c = cv.getContext('2d')
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch !== '.') {
        c.fillStyle = pal[ch]
        c.fillRect(x, y, 1, 1)
      }
    }),
  )
  return cv
}

const PK = 0.6
const POSE = {
  idle0: {
    bd: [28, 41, 21, 4],
    nk: [41, 36, 6, 6],
    hd: [46, 31, 5.5, 5],
    st: [
      [44, 27, 41, 16],
      [48, 27, 52, 17],
    ],
    sh: [23, 28, 13],
  },
  idle1: {
    bd: [28, 41, 21, 4.2],
    nk: [41, 36, 6, 6],
    hd: [46, 31.4, 5.5, 5],
    st: [
      [44, 27, 40, 17],
      [48, 27, 53, 18.5],
    ],
    sh: [23, 28.4, 13],
  },
  crawl: {
    bd: [30, 41.5, 24, 3.5],
    nk: [44, 37, 6, 5.5],
    hd: [50, 33, 5.5, 5],
    st: [
      [48, 29, 47, 18],
      [52, 29, 57, 20],
    ],
    sh: [24, 29, 13],
    rot: 0.3,
  },
  tuck: { bd: [26, 42, 12, 2.6], sh: [26, 30, 13] },
  squash: { bd: [27, 42.5, 15, 2.2], sh: [25, 31.5, 13.4] },
}

// 3 x 5 digits for the HUD dew counter.
export const DIG = {
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '111', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
  '/': ['001', '001', '010', '100', '100'],
}

let cache = null

// Builds every sprite on first use (needs a browser canvas), then reuses them.
export function getSprites() {
  if (cache) return cache
  const SPR = {}
  for (const k in POSE) SPR[k] = renderPip(POSE[k], PK)
  SPR.spin = Array.from({ length: 8 }, (_, i) =>
    renderPip({ sh: [29, 31, 13], rot: (-i * Math.PI) / 4 }, PK),
  )
  const ANTS = [renderAnt(0.72, 0, false), renderAnt(0.72, 1, false), renderAnt(0.72, 0, true)]
  const IMG = {
    dew: pat(['..a..', '.aba.', '.abb.', 'abcbb', 'abbbb', 'abbba', '.aaa.'], {
      a: '#2a6fa8',
      b: '#4fb3e8',
      c: '#e8f6ff',
    }),
    heart: pat(['.aa.aa.', 'abbabba', 'acbbbba', 'abbbbba', '.abbba.', '..aba..', '...a...'], {
      a: '#3a0f1a',
      b: '#e0455f',
      c: '#ffd0d8',
    }),
    heartE: pat(['.aa.aa.', 'abbabba', 'abbbbba', 'abbbbba', '.abbba.', '..aba..', '...a...'], {
      a: '#3a0f1a',
      b: '#3a2a33',
    }),
    mush: pat(
      [
        '..aaaaaa..',
        '.abbcbbba.',
        'abcbbbbcba',
        'abbbbbbbba',
        '.aaaaaaaa.',
        '...dede...',
        '...deed...',
        '...deed...',
      ],
      { a: '#5a1a3a', b: '#e05a9a', c: '#ffd0e8', d: '#e8d8c0', e: '#bba890' },
    ),
    mushG: pat(['..aaaa..', '.abcbba.', 'abbbbcba', '.aaaaaa.', '...dd...', '...dd...'], {
      a: '#123a3a',
      b: '#3fb0a0',
      c: '#c8fff0',
      d: '#9ac0b0',
    }),
    acorn: pat(
      [
        '....a.....',
        '..bbbbbb..',
        '.bcbcbcbb.',
        'bbcbcbcbbb',
        '.aaaaaaaa.',
        '.deeeeeed.',
        '.deffeeed.',
        '.deffeeed.',
        '.deeeeeed.',
        '..deeeed..',
        '...deed...',
        '....dd....',
      ],
      { a: '#3a2210', b: '#7a5230', c: '#a07040', d: '#8a5a10', e: '#e0a82c', f: '#fff0a0' },
    ),
    crystal: pat(['..a..', '.aba.', '.abc.', 'abbca', 'abbca', '.abc.', '..a..'], {
      a: '#0f5a5a',
      b: '#3fd0c0',
      c: '#c8fff4',
    }),
    sign: pat(
      [
        'aaaaaaaaa',
        'abbbbbbba',
        'abcccccba',
        'abbbbbbba',
        'aaaaaaaaa',
        '....d....',
        '....d....',
        '....d....',
      ],
      { a: '#2a1808', b: '#a07040', c: '#5a3a1f', d: '#5a3a1f' },
    ),
    heartBig: pat(
      [
        '.aaa.aaa.',
        'abbbabbba',
        'abcbbbbba',
        'abbbbbbba',
        'abbbbbbba',
        '.abbbbba.',
        '..abbba..',
        '...aba...',
        '....a....',
      ],
      { a: '#3a0f1a', b: '#e0455f', c: '#ffd0d8' },
    ),
  }
  // The long way round (patterns from images/html_mockups/slime_platformer_snake_route_map.html)
  const ACORN_ROWS = [
    '....a.....',
    '..bbbbbb..',
    '.bcbcbcbb.',
    'bbcbcbcbbb',
    '.aaaaaaaa.',
    '.deeeeeed.',
    '.deffeeed.',
    '.deffeeed.',
    '.deeeeeed.',
    '..deeeed..',
    '...deed...',
    '....dd....',
  ]
  IMG.roll = pat(ACORN_ROWS, {
    a: '#2a1808',
    b: '#6b4524',
    c: '#8a5d33',
    d: '#5a3a1f',
    e: '#a06a3a',
    f: '#d8a070',
  })
  IMG.hook = IMG.roll // on the long way round, the acorn is the grappling hook
  IMG.vial = pat(['..aaa..', '..bbb..', '.aaaaa.', 'acdddda', 'acdddda', 'addddda', '.aaaaa.'], {
    a: '#1a3a5a',
    b: '#c8a070',
    c: '#e8f6ff',
    d: '#4fb3e8',
  })
  IMG.cap = pat(['..aaaaa..', '.abcbbba.', 'abcbbbbba', 'abbbbbbba', 'aeaeaeaea', '.a.a.a.a.'], {
    a: '#4a0f12',
    b: '#d8343a',
    c: '#ffb0a8',
    e: '#e0e0e8',
  })
  IMG.lore = pat(
    ['aaaaaa.', 'abbbbba', 'abccbba', 'abbbbba', 'abcccba', 'abbbbba', 'abccbba', 'aaaaaaa'],
    { a: '#5a3a1f', b: '#f0e2c0', c: '#9a8060' },
  )
  IMG.shell = pat(
    [
      '...aaaa...',
      '.aabbbbaa.',
      'abbccccbba',
      'abcbbbbcba',
      'abcbddbcba',
      'abcbbdbcba',
      'abccccccba',
      '.abbbbbba.',
      '..aaaaaa..',
    ],
    { a: '#5a3a10', b: '#e0a82c', c: '#8a5a10', d: '#fff0a0' },
  )
  const CROW_ROWS = [
    '......aaaa......',
    '.....abbbba.....',
    '....abbcbbba....',
    '..ddabbbbbba....',
    '...dabbbbbbbaa..',
    '.....abbbbbbbbaa',
    '....abbbbbbbbbba',
    '...abbbbbbbbbba.',
    '..abbbbbbbbbaa..',
    '...aabbbbbaa....',
    '.....e...e......',
    '....ee..ee......',
  ]
  IMG.crow = pat(CROW_ROWS, {
    a: '#0e0c14',
    b: '#2a2638',
    c: '#ffd27a',
    d: '#e0a82c',
    e: '#c99a5e',
  })
  IMG.crowHurt = pat(CROW_ROWS, {
    a: '#ffd27a',
    b: '#ffffff',
    c: '#ffffff',
    d: '#ffffff',
    e: '#ffffff',
  })
  cache = { SPR, ANTS, IMG }
  return cache
}
