// Sizes, tile ids, physics and the pixel-art palettes for Slow & Steady.
// The hex values here are the game's art (painted onto the canvas), not UI
// colors; the page around the canvas uses the design-system tokens.

export const SC = 2 // canvas pixels per art pixel
export const VW = 450 // viewport, in art pixels
export const VH = 350
export const TS = 16 // tile size
export const RC = 45 // columns per room
export const RR = 40 // rows per room
export const ROOM_W = RC * TS
export const ROOM_H = RR * TS

export const E = 0
export const GROUND = 1
export const MOSS = 2
export const PLAT = 3
export const THORN = 4
export const WATER = 6
export const CRACK = 7
export const BARK = 9
export const STONE = 10
export const isSolid = (t) => t === GROUND || t === MOSS || t === CRACK || t === BARK || t === STONE

export const GRAV = 1000
export const SPEED = 88
export const JUMP = 320
export const MAXFALL = 300
export const DASH = 250

export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]
const RGB = {}
export const rgb = (h) =>
  RGB[h] ||
  (RGB[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)])
export const mix = (a, b, t) => {
  const A = rgb(a)
  const B = rgb(b)
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  )
}
// Ordered dithering between the steps of a ramp.
export const dith = (r, l, x, y) => {
  l = Math.max(0, Math.min(1, l))
  const t = l * (r.length - 1)
  const b = Math.floor(t)
  return r[Math.min(r.length - 1, b + ((t - b) * 16 > BAYER[y & 3][x & 3] + 0.5 ? 1 : 0))]
}
export function h2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return (h ^ (h >>> 16)) >>> 0
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const rnd = (a, b) => a + Math.random() * (b - a)

export const SHELL = ['#2a0f1f', '#5c1d31', '#962f33', '#c9553a', '#ec8a4b', '#ffc47a', '#fff0c4']
export const SKIN = ['#2b1d22', '#5a3f39', '#94704f', '#c9a46b', '#ecd59a', '#fff6d2']
export const EYE = ['#120a18', '#2e2240']
export const RIM = '#8fe0ff'
export const ANT = ['#100a0e', '#2a1c22', '#523638', '#86584a', '#c08a68']
export const GR = [
  ['#1a120f', '#2b1f19', '#433126', '#5c4331', '#76573f'],
  ['#14181d', '#1e252c', '#2b343d', '#3c4852', '#55626c'],
  ['#170e0a', '#26170f', '#3a2416', '#52331f', '#6e4a2c'],
]
export const TOP = [
  ['#2f6b34', '#3f8a3c', '#5fae4a', '#8fe070'],
  ['#1e4a44', '#2f6e5f', '#4fa08a', '#86d8bf'],
  ['#5a3a1f', '#7a5230', '#a07040', '#c99a5e'],
]
export const STN = [
  ['#3b1a12', '#6b2e1c', '#9a4a2a', '#c46a3a', '#e0905a'],
  ['#2a3038', '#3e4852', '#56626e', '#72808c', '#98a6b0'],
  ['#2a3038', '#3e4852', '#56626e', '#72808c', '#98a6b0'],
]
export const BARKR = ['#1c110b', '#33200f', '#4e3218', '#6b4524', '#8a5d33']
export const MOSSR = ['#0f2a1a', '#1d4a2a', '#2f7038', '#4f9a44', '#7cc85a', '#b0ef7a']
export const PLR = [
  ['#1d4a2a', '#3f8a3c', '#6cc04f', '#a6e57a'],
  ['#1e252c', '#3c4852', '#5e6c78', '#8c9aa6'],
  ['#26170f', '#52331f', '#7a5230', '#a07040'],
]
export const THR = ['#2a0e1c', '#5a1a30', '#8c2f45', '#c4506a', '#e88aa0']
export const SKY = ['#141932', '#1d2747', '#2a3a5c', '#3a536b', '#4f6f74']
export const GLOW = ['#4f6f74', '#8fae8a', '#d8d6a0', '#fff2c0']
export const CAVE = ['#0b0f13', '#11181e', '#172129', '#1e2b35', '#273946']
export const SOIL = ['#0e0806', '#170e0a', '#22150e', '#2e1d13', '#3d281a']

// Themes 3-5 are the long way round: sky (top row), garden (middle), tunnels (bottom).
GR.push(
  ['#2a180c', '#4a2e18', '#6b4524', '#8a5d33', '#a8784a'],
  ['#1f150f', '#3a281c', '#56402c', '#76573f', '#93724f'],
  ['#161b20', '#252d35', '#36414b', '#4b5865', '#66737e'],
)
TOP.push(
  ['#7a5230', '#a8784a', '#c4955e', '#e0b57a'],
  ['#2f6b34', '#3f8a3c', '#5fae4a', '#a6e57a'],
  ['#36414b', '#4b5865', '#66737e', '#8c9aa6'],
)
STN.push(GR[3], GR[4], GR[5])
PLR.push(PLR[0], PLR[0], PLR[1])
export const SKYD = ['#4f7fae', '#6a9cc6', '#8fbcd8', '#b8d8e6', '#d6eaee']
export const GBG = ['#2a4d38', '#3a6346', '#4f7a55', '#6a9a6a']
export const BUSH = ['#13291b', '#1a3424', '#22422e']
export const TUNNEL = ['#0c1014', '#12181e', '#19222a', '#212c36']
export const WAT = ['#1f5a8a', '#2f7ab0', '#4f9fd0', '#7fc0e8']

// Per theme: how the ground is textured, the world-map colors for open space and
// ground, the room color on the HUD mini map, and the floating motes.
export const THEMES = [
  { ground: 'grain', ovE: '#22304a', ovG: '#76573f', hud: '#3a536b', mote: 'fireflies' },
  { ground: 'brick', ovE: '#121a20', ovG: '#55626c', hud: '#1e3a40', mote: 'spores' },
  { ground: 'roots', ovE: '#1c120c', ovG: '#6e4a2c', hud: '#4a3020', mote: 'soil' },
  { ground: 'grain', ovE: '#8fbcd8', ovG: '#8a5d33', hud: '#6a9cc6', mote: 'pollen' },
  { ground: 'grain', ovE: '#3a6346', ovG: '#76573f', hud: '#2f6e4a', mote: 'fireflies' },
  { ground: 'brick', ovE: '#19222a', ovG: '#4b5865', hud: '#36414b', mote: 'spores' },
]
export const MOTE_COLOR = { spores: '#86d8bf', soil: '#c99a5e', pollen: '#fff6c0' }

// World-map colors for the tiles that look the same in every theme.
export const OVC = {
  [MOSS]: '#4f9a44',
  [PLAT]: '#a6e57a',
  [THORN]: '#c4506a',
  [CRACK]: '#e0b070',
  [BARK]: '#6b4524',
  [STONE]: '#c46a3a',
  [WATER]: '#4f9fd0',
}
export const MAP_MARKS = { dew: '#4fb3e8', save: '#e05a9a', pickup: '#ffd27a' }
export const LEGEND = [
  { label: 'ground', color: THEMES[0].ovG },
  { label: 'moss (climb)', color: OVC[MOSS] },
  { label: 'leaf platform', color: OVC[PLAT] },
  { label: 'thorns', color: OVC[THORN] },
  { label: 'cracked wall', color: OVC[CRACK] },
  { label: 'water', color: OVC[WATER] },
  { label: 'dew', color: MAP_MARKS.dew },
  { label: 'save', color: MAP_MARKS.save },
  { label: 'pickup', color: MAP_MARKS.pickup },
]
