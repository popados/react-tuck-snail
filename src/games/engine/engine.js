import { createAudio } from '@/games/engine/audio'
import {
  ANT,
  BAYER,
  clamp,
  CRACK,
  DASH,
  dith,
  E,
  GR,
  GRAV,
  isSolid,
  JUMP,
  MAP_MARKS,
  MAXFALL,
  MOSS,
  MOTE_COLOR,
  PLAT,
  rnd,
  ROOM_H,
  ROOM_W,
  SC,
  SPEED,
  THEMES,
  THORN,
  TS,
  VH,
  VW,
  WATER,
} from '@/games/engine/pixels'
import { DIG, getSprites } from '@/games/engine/sprites'
import {
  overviewColor,
  paintBackground,
  paintOverview,
  paintTiles,
  paintWater,
} from '@/games/engine/tiles'
import { createWorld } from '@/games/engine/world'

const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyK: 'jump',
  KeyX: 'dash',
  KeyJ: 'dash',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyC: 'hook',
  KeyL: 'hook',
}
const HOOK_RANGE = 9 * 16 // how far the grappling hook reaches (9 tiles)
const HOOK_PULL = 300 // how fast it reels Pip in

const offscreen = (w, h) => {
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  return cv
}
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
const TWINKLE = {
  grip: '#86f0d8',
  heart: '#ffb0c0',
  vial: '#c8ecf8',
  cap: '#ffb0a8',
  hook: '#e0b070',
  lore: '#f0e2c0',
}
const timeText = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

export const INITIAL_UI = {
  phase: 'title', // title | play | win
  paused: false,
  room: null,
  roomShown: false,
  hint: '',
  banner: null,
  readout: 'position · press start',
  result: '',
}

// Runs a game's map on `screen` (900 x 700) and keeps `overview` (the world
// map) in sync. `map` comes from the game's folder (src/games/<game>/game.js). Everything the page shows outside the canvas (title, pause and
// win screens, room name, hints, banners, readout) goes out through
// onChange(ui), so React draws it. Returns the controls; call destroy() when
// the component unmounts.
export function createPlatformer({ screen, overview, onChange, map }) {
  const sctx = screen.getContext('2d')
  const ovx = overview?.getContext('2d')
  if (!sctx) return null
  sctx.imageSmoothingEnabled = false
  const RM = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const { SPR, ANTS, IMG } = getSprites()
  const audio = createAudio()
  const sfx = (type) => audio.play(type)

  // Painted once: the background, the water and an empty tile layer (tiles
  // are repainted on every run, since cracked walls break).
  const first = createWorld(map)
  const bgCv = offscreen(first.tw * TS, first.th * TS)
  paintBackground(first, bgCv)
  const waterCv = offscreen(first.tw * TS, first.th * TS)
  paintWater(first, waterCv)
  const tileCv = offscreen(first.tw * TS, first.th * TS)
  const ovBase = offscreen(first.tw, first.th)
  const tiles = { cv: tileCv, ctx: tileCv.getContext('2d'), img: null }
  const low = offscreen(VW, VH)
  const g = low.getContext('2d')
  g.imageSmoothingEnabled = false
  const dark = offscreen(VW, VH)
  const dk = dark.getContext('2d')

  let ui = { ...INITIAL_UI }
  const setUi = (patch) => {
    if (Object.keys(patch).every((k) => ui[k] === patch[k])) return
    ui = { ...ui, ...patch }
    onChange?.(ui)
  }

  let W = first
  const P = { w: 20, h: 15 }
  const cam = { x: 0, y: 0, look: 0 }
  let particles = []
  let motes = []
  let hitStop = 0
  let shake = 0
  let glow = 0
  let glowAt = { x: 0, y: 0 }
  let amb = 1
  let curRoom = 0
  let visited = []
  let clock = 0
  let fade = 0
  let debug = false
  let bannerT = 0
  let roomT = 0
  const keys = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    dash: false,
    hook: false,
  }

  const rooms = () => W.meta.rooms
  const roomAt = (x, y) => W.roomIndex(Math.floor(x / TS), Math.floor(y / TS))
  const roomX = (i) => (i % W.meta.cols) * ROOM_W
  const roomY = (i) => Math.floor(i / W.meta.cols) * ROOM_H
  // Keeps the camera inside room i.
  const clampCam = (i, x, y) => ({
    x: clamp(x, roomX(i), roomX(i) + ROOM_W - VW),
    y: clamp(y, roomY(i), roomY(i) + ROOM_H - VH),
  })

  function reset() {
    W = createWorld(map)
    tiles.img = tiles.ctx.createImageData(tileCv.width, tileCv.height)
    paintTiles(W, tiles, 0, 0, W.tw - 1, W.th - 1)
    paintOverview(W, ovBase)
    if (overview) {
      overview.width = 810
      overview.height = Math.round((810 * W.th) / W.tw)
    }
    const abilities = W.meta.abilities
    Object.assign(P, {
      x: W.start.x - 10,
      y: W.start.y - 15,
      vx: 0,
      vy: 0,
      face: 1,
      onGround: true,
      coyote: 0,
      jumpBuf: 0,
      jumpCut: false,
      dashQ: 0,
      dashT: 0,
      dashCD: 0,
      dashAir: true,
      cling: 0,
      wallLock: 0,
      inv: 0,
      hearts: 3,
      maxHearts: 3,
      hasGrip: false,
      canRoll: abilities.roll,
      hasVial: false,
      hasCap: false,
      hasHook: false,
      hookQ: 0,
      hook: null,
      hookMiss: null,
      ceil: false,
      inWater: false,
      dew: 0,
      deaths: 0,
      dropT: 0,
      squash: 0,
      anim: 0,
      save: { ...W.start },
      onSave: -1,
    })
    particles = []
    motes = []
    hitStop = 0
    shake = 0
    glow = 0
    curRoom = roomAt(P.x + P.w / 2, P.y + P.h / 2)
    visited = rooms().map((_, i) => i === curRoom)
    clock = 0
    fade = 0
    Object.assign(cam, clampCam(curRoom, P.x - VW / 2, P.y - VH / 2))
    cam.look = 0
    amb = rooms()[curRoom].amb
  }

  /* ---------- input ---------- */
  function press(k) {
    // every fresh hop press counts, even while up (which also hops) is held
    if (k === 'jump') P.jumpBuf = 0.12
    if (k === 'dash' && !keys.dash) P.dashQ = 0.1
    if (k === 'hook' && !keys.hook) P.hookQ = 0.12
    keys[k] = true
  }
  function release(k) {
    keys[k] = false
    if (k === 'jump') P.jumpCut = true
  }
  const clearKeys = () => {
    for (const k in keys) keys[k] = false
  }

  /* ---------- overlays ---------- */
  const banner = (title, sub, sec) => {
    setUi({ banner: { title, sub } })
    bannerT = sec
  }
  const showRoom = (i) => {
    setUi({ room: i, roomShown: true })
    roomT = 2
  }

  /* ---------- particles ---------- */
  const add = (n, f) => {
    for (let i = 0; i < n; i++) particles.push(f())
  }
  function burstHit(x, y) {
    add(1, () => ({ k: 'ring', x, y, life: 0, max: 0.4 }))
    add(16, () => {
      const a = rnd(0, 6.28)
      const s = rnd(60, 170)
      return {
        k: 'spark',
        x,
        y,
        px: x,
        py: y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - 40,
        life: 0,
        max: rnd(0.25, 0.5),
      }
    })
    add(7, () => {
      const a = rnd(0, 6.28)
      const s = rnd(90, 150)
      return { k: 'shard', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 0.2 }
    })
    add(8, () => ({ k: 'slime', x, y, vx: rnd(-90, 90), vy: rnd(-130, -40), life: 0, max: 1.2 }))
    glow = 1
    glowAt = { x, y }
  }
  function dustAt(x, y, n, spread) {
    add(n, () => ({
      k: 'dust',
      x: x + rnd(-spread, spread),
      y,
      vx: rnd(-30, 30),
      vy: rnd(-18, -3),
      r: rnd(1.2, 2.6),
      life: 0,
      max: rnd(0.3, 0.55),
    }))
  }
  function breakTile(tx, ty) {
    if (W.T(tx, ty) !== CRACK) return
    W.setT(tx, ty, E)
    const theme = W.themeAt(tx, ty)
    const cx = tx * TS + 8
    const cy = ty * TS + 8
    add(6, () => ({
      k: 'debris',
      x: cx + rnd(-6, 6),
      y: cy + rnd(-6, 6),
      vx: rnd(-60, 90) * P.face,
      vy: rnd(-140, -30),
      c: GR[theme][rnd(2, 5) | 0],
      life: 0,
      max: rnd(0.6, 1.1),
    }))
    add(4, () => ({
      k: 'dust',
      x: cx + rnd(-6, 6),
      y: cy + rnd(-6, 6),
      vx: rnd(-20, 20),
      vy: rnd(-20, 5),
      r: rnd(1.5, 3),
      life: 0,
      max: 0.5,
    }))
    paintTiles(W, tiles, tx - 1, ty - 1, tx + 1, ty + 1)
    const c = ovBase.getContext('2d')
    c.fillStyle = overviewColor(W, E, tx, ty)
    c.fillRect(tx, ty, 1, 1)
    shake = Math.max(shake, 0.12)
  }

  /* ---------- physics ---------- */
  function probeGround(o, ignorePlat) {
    const by = o.y + o.h
    const ty = Math.floor((by + 1) / TS)
    if (Math.abs(by - ty * TS) > 1.01) return false
    for (let tx = Math.floor(o.x / TS); tx <= Math.floor((o.x + o.w - 0.01) / TS); tx++) {
      const t = W.T(tx, ty)
      if (isSolid(t) || (t === PLAT && !ignorePlat)) return true
    }
    return false
  }
  function moveX(dx) {
    P.x += dx
    if (!dx) return
    const y0 = Math.floor(P.y / TS)
    const y1 = Math.floor((P.y + P.h - 0.01) / TS)
    const tx = dx > 0 ? Math.floor((P.x + P.w - 0.01) / TS) : Math.floor(P.x / TS)
    if (P.dashT > 0) {
      let any = false
      for (let ty = y0 - 1; ty <= y1; ty++)
        if (W.T(tx, ty) === CRACK) {
          breakTile(tx, ty)
          any = true
        }
      if (any) sfx('brk')
    }
    for (let ty = y0; ty <= y1; ty++) {
      if (isSolid(W.T(tx, ty))) {
        P.x = dx > 0 ? tx * TS - P.w : (tx + 1) * TS
        if (P.dashT > 0) {
          // bonk: bounce back off the wall
          P.dashT = 0
          P.vx = -P.face * 70
          P.vy = -120
          add(6, () => ({
            k: 'spark',
            x: P.x + (P.face > 0 ? P.w : 0),
            y: P.y + 8,
            px: 0,
            py: 0,
            vx: -P.face * rnd(30, 100),
            vy: rnd(-80, 20),
            life: 0,
            max: 0.3,
          }))
          shake = Math.max(shake, 0.1)
          sfx('land')
        } else P.vx = 0
        return
      }
    }
  }
  function moveY(dy) {
    const prevB = P.y + P.h
    P.y += dy
    if (!dy) return
    const x0 = Math.floor(P.x / TS)
    const x1 = Math.floor((P.x + P.w - 0.01) / TS)
    if (dy > 0) {
      const ty = Math.floor((P.y + P.h - 0.01) / TS)
      for (let tx = x0; tx <= x1; tx++) {
        const t = W.T(tx, ty)
        if (isSolid(t) || (t === PLAT && P.dropT <= 0 && prevB <= ty * TS + 0.5)) {
          P.y = ty * TS - P.h
          P.vy = 0
          return
        }
      }
    } else {
      const ty = Math.floor(P.y / TS)
      for (let tx = x0; tx <= x1; tx++)
        if (isSolid(W.T(tx, ty))) {
          P.y = (ty + 1) * TS
          P.vy = 0
          return
        }
    }
  }
  function mossBeside(side) {
    const tx = side > 0 ? Math.floor((P.x + P.w + 1) / TS) : Math.floor((P.x - 1) / TS)
    for (let ty = Math.floor((P.y + 3) / TS); ty <= Math.floor((P.y + P.h - 3) / TS); ty++)
      if (W.T(tx, ty) === MOSS) return true
    return false
  }
  // Moss right above Pip's head (for crawling along ceilings with the dew vial).
  function mossAbove() {
    const ty = Math.floor((P.y - 1) / TS)
    if (P.y - (ty + 1) * TS > 1) return false
    for (let tx = Math.floor((P.x + 3) / TS); tx <= Math.floor((P.x + P.w - 3) / TS); tx++)
      if (W.T(tx, ty) === MOSS) return true
    return false
  }
  const waterAt = (x, y) => W.T(Math.floor(x / TS), Math.floor(y / TS)) === WATER
  function hurt(dir) {
    if (P.inv > 0 || ui.phase !== 'play') return
    P.hearts--
    P.inv = 1.1
    P.vx = dir * 140
    P.vy = -220
    P.wallLock = 0.25
    P.cling = 0
    P.ceil = false
    P.dashT = 0
    P.hook = null
    shake = Math.max(shake, 0.22)
    sfx('hurt')
    add(8, () => ({
      k: 'slime',
      x: P.x + 10,
      y: P.y + 6,
      vx: rnd(-80, 80),
      vy: rnd(-120, -30),
      life: 0,
      max: 1,
    }))
    if (P.hearts <= 0) {
      P.deaths++
      fade = 0.9
    }
  }
  function respawn() {
    P.x = P.save.x - 10
    P.y = P.save.y - P.h
    P.vx = 0
    P.vy = 0
    P.hearts = P.maxHearts
    P.inv = 1
    P.cling = 0
    P.ceil = false
    P.dashT = 0
    P.hook = null
    curRoom = roomAt(P.x + P.w / 2, P.y + P.h / 2)
    Object.assign(cam, clampCam(curRoom, P.x - VW / 2, P.y - VH / 2))
  }

  // The grappling hook flies up and ahead (straight up when only up is held)
  // and catches on the first wall, ceiling or leaf within reach.
  function fireHook(ax) {
    const ox = P.x + P.w / 2
    const oy = P.y + P.h / 2
    const dx = keys.up && !ax ? 0 : ax || P.face
    const n = Math.hypot(dx, 1)
    for (let d = 8; d <= HOOK_RANGE; d += 4) {
      const x = ox + (dx / n) * d
      const y = oy - d / n
      const t = W.T(Math.floor(x / TS), Math.floor(y / TS))
      if (isSolid(t) || t === PLAT) {
        // A leaf is caught by its top edge, and Pip is reeled up to stand on it
        // (leaves let Pip through from below).
        const top = Math.floor(y / TS) * TS
        const leaf = t === PLAT
        P.hook = {
          x,
          y: leaf ? top : y,
          toY: leaf ? top - P.h / 2 : y,
          t: 0,
          stall: 0,
          lastD: d,
        }
        P.hookMiss = null
        P.jumpBuf = 0
        P.cling = 0
        P.ceil = false
        P.dashT = 0
        sfx('dash')
        return
      }
    }
    P.hookMiss = { x: ox + (dx / n) * HOOK_RANGE, y: oy - HOOK_RANGE / n, t: 0.18 }
    sfx('land')
  }

  function step(dt) {
    const ax = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
    P.jumpBuf -= dt
    P.coyote -= dt
    P.dashCD -= dt
    P.inv -= dt
    P.wallLock -= dt
    P.dashQ -= dt
    P.hookQ -= dt
    if (P.hookMiss && (P.hookMiss.t -= dt) <= 0) P.hookMiss = null
    P.dropT -= dt
    P.squash -= dt
    P.anim += dt
    if (fade > 0) {
      fade -= dt
      if (fade <= 0) respawn()
      return
    }
    // in and out of water
    const wet = waterAt(P.x + P.w / 2, P.y + P.h / 2)
    if (wet !== P.inWater) {
      P.inWater = wet
      add(6, () => ({
        k: 'twinkle',
        x: P.x + P.w / 2 + rnd(-8, 8),
        y: P.y + P.h / 2,
        vx: rnd(-30, 30),
        vy: rnd(-60, -20),
        life: 0,
        max: 0.4,
        c: '#c8ecf8',
      }))
      sfx('land')
    }
    if (P.hasHook && P.hookQ > 0 && !P.hook && P.dashT <= 0) {
      P.hookQ = 0
      fireHook(ax)
    }
    // spin dash
    if (
      P.canRoll &&
      P.dashQ > 0 &&
      P.dashCD <= 0 &&
      (P.onGround || P.dashAir || P.cling || P.ceil)
    ) {
      P.ceil = false
      if (P.cling) {
        P.face = -P.cling
        P.cling = 0
      } else if (ax) P.face = ax
      P.dashT = 0.28
      P.dashCD = 0.42
      P.dashQ = 0
      if (!P.onGround) P.dashAir = false
      add(8, () => ({
        k: 'dust',
        x: P.x + 10 - P.face * 8,
        y: P.y + P.h - 1,
        vx: -P.face * rnd(20, 60),
        vy: rnd(-20, -4),
        r: rnd(1.5, 3),
        life: 0,
        max: rnd(0.35, 0.6),
      }))
      sfx('dash')
    }
    if (P.dashT > 0) {
      P.dashT -= dt
      P.vx = P.face * DASH
      P.vy = 0
      if (Math.random() < 0.7)
        particles.push({
          k: 'line',
          x: P.x + 10 - P.face * 10,
          y: P.y + Math.round(rnd(2, P.h - 2)),
          len: rnd(6, 14),
          dir: P.face,
          life: 0,
          max: 0.15,
        })
      if (Math.random() < 0.35)
        particles.push({
          k: 'slime',
          x: P.x + 10 - P.face * 8,
          y: P.y + 6,
          vx: -P.face * rnd(40, 80),
          vy: rnd(-60, -20),
          life: 0,
          max: 1,
        })
      if (P.onGround && Math.random() < 0.5) dustAt(P.x + 10 - P.face * 8, P.y + P.h - 1, 1, 2)
      if (P.dashT <= 0) P.vx = P.face * SPEED
    } else if (P.hook) {
      // reeled in toward the hook; let go on arrival, when stuck, or with a hop
      const h = P.hook
      const dx = h.x - (P.x + P.w / 2)
      const dy = h.toY - (P.y + P.h / 2)
      const d = Math.hypot(dx, dy) || 1
      h.t += dt
      h.stall = d > h.lastD - 0.5 ? h.stall + dt : 0
      h.lastD = d
      if (P.jumpBuf > 0 || d < 12 || h.stall > 0.1 || h.t > 0.9) {
        P.hook = null
        P.vx = (dx / d) * 110
        P.vy = P.jumpBuf > 0 ? -JUMP : -260
        if (P.jumpBuf > 0) sfx('jump')
        P.jumpBuf = 0
        P.jumpCut = false
        P.dashAir = true
        P.wallLock = 0.12
      } else {
        P.vx = (dx / d) * HOOK_PULL
        P.vy = (dy / d) * HOOK_PULL
        if (dx) P.face = Math.sign(dx)
      }
    } else if (P.cling) {
      P.vx = 0
      P.vy = keys.up ? -62 : keys.down ? 62 : 0
      P.dashAir = true
      P.face = P.cling
      if (P.jumpBuf > 0) {
        P.jumpBuf = 0
        P.vx = -P.cling * 170
        P.vy = -310
        P.face = -P.cling
        P.cling = 0
        P.wallLock = 0.18
        sfx('jump')
        dustAt(P.x + 10, P.y + 8, 4, 3)
      } else if (ax === -P.cling) {
        P.vx = -P.cling * 50
        P.cling = 0
      }
    } else if (P.ceil) {
      // crawling along a mossy ceiling, upside down
      P.vx = ax * SPEED * 0.7
      P.vy = 0
      P.dashAir = true
      if (ax) P.face = ax
      if (P.jumpBuf > 0 || keys.down) {
        P.jumpBuf = 0
        P.ceil = false
        P.vy = 40
      }
    } else {
      if (P.wallLock <= 0) {
        const target = ax * SPEED * (P.inWater ? 0.6 : 1)
        const acc = P.onGround ? 1000 : 650
        P.vx = P.vx < target ? Math.min(target, P.vx + acc * dt) : Math.max(target, P.vx - acc * dt)
        if (ax) P.face = ax
      }
      if (P.inWater) {
        // water: slow sinking. With the bottle cap, holding up or hop floats Pip up.
        P.vy = Math.min(P.vy + GRAV * 0.35 * dt, 70)
        if (P.hasCap && (keys.up || keys.jump))
          P.vy = Math.max(P.vy - 700 * dt, Math.min(P.vy, -120)) // never slows a hop
      } else P.vy = Math.min(P.vy + GRAV * dt, MAXFALL)
      if (P.jumpCut) {
        if (P.vy < -140) P.vy = -140
        P.jumpCut = false
      }
      // At the surface anyone can hop out; deeper down only the bottle cap
      // floats, and without it Pip can only hop off the bottom.
      const surface = P.inWater && !waterAt(P.x + P.w / 2, P.y - 4)
      if (P.inWater && P.jumpBuf > 0 && (P.onGround || surface || P.hasCap)) {
        P.vy = surface ? -JUMP : P.hasCap ? -240 : -JUMP * 0.8
        P.jumpBuf = 0
        P.onGround = false
        sfx('jump')
      } else if (!P.inWater && P.jumpBuf > 0 && (P.onGround || P.coyote > 0)) {
        const under = W.T(Math.floor((P.x + P.w / 2) / TS), Math.floor((P.y + P.h + 1) / TS))
        if (keys.down && P.onGround && under === PLAT) {
          P.dropT = 0.25
          P.jumpBuf = 0
          P.onGround = false
        } else {
          P.vy = -JUMP
          P.jumpBuf = 0
          P.coyote = 0
          P.onGround = false
          sfx('jump')
          dustAt(P.x + 10, P.y + P.h - 1, 4, 4)
        }
      }
    }
    P.jumpCut = P.jumpCut && P.vy < 0
    moveX(P.vx * dt)
    moveY(P.vy * dt)
    const was = P.onGround
    P.onGround = probeGround(P, P.dropT > 0)
    if (P.onGround) {
      if (!was) {
        P.dashAir = true
        P.squash = 0.1
        if (P.vy >= 0) {
          dustAt(P.x + 10, P.y + P.h - 1, 3, 6)
          sfx('land')
        }
      }
      P.coyote = 0.1
    } else if (was && P.vy >= 0) P.coyote = 0.1
    if (P.cling) {
      if (!mossBeside(P.cling)) {
        // climbed over the top: pop up onto the ledge
        if (keys.up || P.vy < 0) {
          P.vy = -230
          P.vx = P.cling * 70
          P.wallLock = 0.15
          P.dashAir = true
        }
        P.cling = 0
      } else if (P.onGround) P.cling = 0
    } else if (
      P.hasGrip &&
      !P.onGround &&
      !P.hook &&
      P.dashT <= 0 &&
      ax &&
      P.wallLock <= 0 &&
      mossBeside(ax)
    ) {
      P.cling = ax
      P.vx = 0
      P.vy = 0
      dustAt(P.x + (ax > 0 ? P.w : 0), P.y + 8, 2, 2)
    }
    // mossy ceilings: hop up into one to hold on (dew vial)
    if (P.ceil && (P.onGround || !mossAbove())) P.ceil = false
    else if (
      P.hasVial &&
      !P.ceil &&
      !P.cling &&
      !P.hook &&
      !P.onGround &&
      P.dashT <= 0 &&
      P.vy <= 0 &&
      mossAbove()
    ) {
      P.ceil = true
      P.vy = 0
      dustAt(P.x + P.w / 2, P.y, 2, 4)
    }
    // thorns
    const hb = { x: P.x + 3, y: P.y + 5, w: P.w - 6, h: P.h - 5 }
    for (let ty = Math.floor(hb.y / TS); ty <= Math.floor((hb.y + hb.h) / TS); ty++)
      for (let tx = Math.floor(hb.x / TS); tx <= Math.floor((hb.x + hb.w) / TS); tx++)
        if (W.T(tx, ty) === THORN && overlap(hb, { x: tx * TS + 1, y: ty * TS + 7, w: 14, h: 9 })) {
          hurt(-P.face || -1)
          P.vy = -280
        }
    // ants
    for (const a of W.ants) {
      if (!a.alive) continue
      a.hurt -= dt
      a.vy = Math.min(a.vy + GRAV * dt, MAXFALL)
      const nx = a.x + a.dir * 22 * dt
      const ftx = Math.floor((a.dir > 0 ? nx + a.w - 0.01 : nx) / TS)
      const r0 = Math.floor(a.y / TS)
      const r1 = Math.floor((a.y + a.h - 0.01) / TS)
      let blocked = false
      for (let r = r0; r <= r1; r++) if (isSolid(W.T(ftx, r))) blocked = true
      const bt = W.T(ftx, Math.floor((a.y + a.h + 1) / TS))
      if (blocked || (a.on && !isSolid(bt) && bt !== PLAT)) a.dir *= -1
      else a.x = nx
      a.y += a.vy * dt
      const ty = Math.floor((a.y + a.h - 0.01) / TS)
      a.on = false
      for (let tx = Math.floor(a.x / TS); tx <= Math.floor((a.x + a.w - 0.01) / TS); tx++) {
        const t = W.T(tx, ty)
        if (a.vy >= 0 && (isSolid(t) || t === PLAT)) {
          a.y = ty * TS - a.h
          a.vy = 0
          a.on = true
          break
        }
      }
      if (P.dashT > 0) {
        const reach = { x: P.x - 3, y: P.y, w: P.w + 6, h: P.h }
        if (overlap(reach, a)) {
          a.hp -= 2
          a.hurt = 0.12
          hitStop = 0.07
          shake = Math.max(shake, 0.2)
          burstHit(a.x + a.w / 2, a.y + a.h / 2)
          sfx('hit')
          P.dashT = 0
          P.vx = -P.face * 90
          P.vy = -170
          P.wallLock = 0.12
          P.dashAir = true
          if (a.hp <= 0) {
            a.alive = false
            sfx('kill')
            add(8, () => ({
              k: 'debris',
              x: a.x + a.w / 2,
              y: a.y + 5,
              vx: rnd(-80, 80),
              vy: rnd(-160, -60),
              c: ANT[rnd(1, 4) | 0],
              life: 0,
              max: rnd(0.6, 1),
            }))
            W.dews.push({ x: a.x + a.w / 2, y: a.y, taken: false, ph: 0, bonus: true })
          }
        }
      } else if (overlap(P, { x: a.x + 2, y: a.y + 2, w: a.w - 4, h: a.h - 2 }))
        hurt(P.x + P.w / 2 < a.x + a.w / 2 ? -1 : 1)
    }
    // the crow: wakes up when Pip is in its room, walks and hops at Pip
    for (const c of W.crows) {
      if (!c.alive || roomAt(c.x, c.y) !== curRoom) continue
      c.hurt -= dt
      c.timer -= dt
      c.vy = Math.min(c.vy + GRAV * dt, MAXFALL)
      if (c.vy >= 0 && probeGround(c, false)) {
        c.vx = c.dir * 40
        if (c.timer <= 0) {
          c.dir = P.x + P.w / 2 < c.x + c.w / 2 ? -1 : 1
          c.vy = -300
          c.vx = c.dir * 90
          c.timer = 1.3 + Math.random()
        }
      }
      c.x += c.vx * dt
      if (c.x < c.min) {
        c.x = c.min
        c.dir = 1
      }
      if (c.x + c.w > c.max) {
        c.x = c.max - c.w
        c.dir = -1
      }
      c.y += c.vy * dt
      const fy = Math.floor((c.y + c.h) / TS)
      for (let tx = Math.floor(c.x / TS); tx <= Math.floor((c.x + c.w - 0.01) / TS); tx++)
        if (c.vy >= 0 && isSolid(W.T(tx, fy))) {
          c.y = fy * TS - c.h
          c.vy = 0
          break
        }
      const reach = { x: P.x - 3, y: P.y, w: P.w + 6, h: P.h }
      if (P.dashT > 0 && c.hurt <= 0 && overlap(reach, c)) {
        c.hp--
        c.hurt = 0.5
        c.dir = P.x + P.w / 2 < c.x + c.w / 2 ? 1 : -1
        hitStop = 0.09
        shake = Math.max(shake, 0.25)
        burstHit(c.x + c.w / 2, c.y + c.h / 2)
        sfx('hit')
        P.dashT = 0
        P.vx = -P.face * 120
        P.vy = -200
        P.wallLock = 0.15
        P.dashAir = true
        if (c.hp <= 0) {
          c.alive = false
          sfx('kill')
          add(12, () => ({
            k: 'debris',
            x: c.x + c.w / 2,
            y: c.y + 6,
            vx: rnd(-90, 90),
            vy: rnd(-180, -60),
            c: '#2a2638',
            life: 0,
            max: rnd(0.6, 1.1),
          }))
          W.pickups.forEach((p) => (p.hidden = false))
          banner('the crow flies off', 'your golden shell is free.', 3)
        }
      } else if (c.hurt <= 0 && overlap(P, { x: c.x + 4, y: c.y + 4, w: c.w - 8, h: c.h - 4 }))
        hurt(P.x + P.w / 2 < c.x + c.w / 2 ? -1 : 1)
    }
    // pickups
    const pc = { x: P.x + P.w / 2, y: P.y + P.h / 2 }
    for (const d of W.dews) {
      if (d.taken) continue
      if (Math.abs(d.x - pc.x) < 13 && Math.abs(d.y - pc.y) < 13) {
        d.taken = true
        P.dew++
        sfx('pick')
        add(6, () => {
          const a = rnd(0, 6.28)
          return {
            k: 'twinkle',
            x: d.x,
            y: d.y,
            vx: Math.cos(a) * 40,
            vy: Math.sin(a) * 40,
            life: 0,
            max: 0.4,
          }
        })
      }
    }
    W.saves.forEach((s, i) => {
      const on = Math.abs(s.x - pc.x) < 14 && Math.abs(s.y - 8 - pc.y) < 16
      if (on && P.onSave !== i) {
        P.onSave = i
        P.save = { x: s.x, y: s.y }
        P.hearts = P.maxHearts
        banner('saved', 'hearts back. you will wake up here.', 1.6)
        sfx('save')
        add(12, () => ({
          k: 'twinkle',
          x: s.x + rnd(-8, 8),
          y: s.y - rnd(4, 14),
          vx: rnd(-15, 15),
          vy: rnd(-50, -20),
          life: 0,
          max: rnd(0.5, 0.9),
          c: '#ffd0e8',
        }))
      }
      if (!on && P.onSave === i) P.onSave = -1
    })
    for (const p of W.pickups) {
      if (p.taken || p.hidden) continue
      if (Math.abs(p.x - pc.x) < 14 && Math.abs(p.y - pc.y) < 16) {
        p.taken = true
        hitStop = 0.18
        glow = 1
        glowAt = { x: p.x, y: p.y }
        add(1, () => ({ k: 'ring', x: p.x, y: p.y, life: 0, max: 0.6 }))
        add(18, () => {
          const a = rnd(0, 6.28)
          const s = rnd(30, 110)
          return {
            k: 'twinkle',
            x: p.x,
            y: p.y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s,
            life: 0,
            max: rnd(0.5, 0.9),
            c: TWINKLE[p.k] ?? '#fff0a0',
          }
        })
        sfx('power')
        if (p.k === 'grip') {
          P.hasGrip = true
          banner(
            'slime grip',
            'hold toward moss to cling. up and down to climb, hop to leap off.',
            4.5,
          )
        }
        if (p.k === 'heart') {
          P.maxHearts++
          P.hearts = P.maxHearts
          banner('heart pod', 'one more heart to carry.', 2.5)
        }
        if (p.k === 'roll') {
          P.canRoll = true
          banner('acorn roll', 'press x to roll. it breaks cracked walls and bumps ants.', 4.5)
        }
        if (p.k === 'hook') {
          P.hasHook = true
          banner(
            'grappling hook',
            'press c to throw it up and ahead, or hold up to throw it straight up. it pulls you in. hop to let go.',
            5,
          )
        }
        if (p.k === 'vial') {
          P.hasVial = true
          banner(
            'dew vial',
            'hop up into a mossy ceiling to hold on. crawl along, press down to let go.',
            4.5,
          )
        }
        if (p.k === 'cap') {
          P.hasCap = true
          banner('bottle cap', 'in water, hold up or hop to float.', 4)
        }
        if (p.k === 'lore')
          banner('a lore page', 'the old snails say the crow only takes what shines.', 4)
        if (p.k === W.meta.goal) {
          const tucks = P.deaths === 1 ? '1 time' : `${P.deaths} times`
          setUi({
            phase: 'win',
            result: `time ${timeText(Math.floor(clock))} · dew ${P.dew}/${W.dews.length} · tucked in ${tucks}`,
          })
        }
      }
    }
    // signs
    let hint = ''
    for (const s of W.signs)
      if (Math.abs(s.x - pc.x) < 40 && Math.abs(s.y - 8 - pc.y) < 30) hint = s.text
    setUi({ hint })
    // room + camera (the camera stays inside the current room)
    const room = roomAt(pc.x, pc.y)
    if (room !== curRoom) {
      curRoom = room
      visited[room] = true
      showRoom(room)
    }
    cam.look += (P.face * 28 - cam.look) * Math.min(1, dt * 2.5)
    const target = clampCam(room, pc.x - VW / 2 + cam.look, pc.y - VH / 2 - 24)
    cam.x += (target.x - cam.x) * (1 - Math.exp(-dt * 8))
    cam.y += (target.y - cam.y) * (1 - Math.exp(-dt * 6))
    amb += (rooms()[room].amb - amb) * Math.min(1, dt * 2.5)
    clock += dt
  }

  function updateParticles(dt) {
    for (const p of particles) {
      p.life += dt
      p.px = p.x
      p.py = p.y
      if (p.k === 'spark') {
        p.vy += 260 * dt
        p.vx *= 0.96
      } else if (p.k === 'slime' || p.k === 'debris') p.vy += 420 * dt
      else if (p.k === 'dust') {
        p.vx *= 0.92
        p.vy *= 0.92
        p.vy -= 6 * dt
      } else if (p.k === 'twinkle') {
        p.vx *= 0.9
        p.vy *= 0.9
      }
      if (p.k !== 'ring' && p.k !== 'line' && !p.splat) {
        p.x += p.vx * dt
        p.y += p.vy * dt
      }
      if (p.k === 'slime' || p.k === 'debris' || p.k === 'spark') {
        const tx = Math.floor(p.x / TS)
        const ty = Math.floor(p.y / TS)
        const t = W.T(tx, ty)
        if (isSolid(t) || t === PLAT) {
          if (p.k === 'slime' && !p.splat && p.vy > 0) {
            p.splat = 1
            p.y = ty * TS - 1
            p.life = Math.max(p.life, p.max - 0.5)
          } else if (p.k === 'debris' && p.vy > 0) {
            p.y = ty * TS - 1
            p.vy *= -0.3
            p.vx *= 0.6
          } else if (p.k === 'spark' && p.vy > 0) {
            p.y = ty * TS - 1
            p.vy *= -0.35
          }
        }
      }
    }
    particles = particles.filter((p) => p.life < p.max)
    // ambient motes: fireflies, rising spores, falling soil, drifting pollen
    const style = THEMES[rooms()[curRoom].theme].mote
    motes = motes.filter(
      (m) =>
        (m.life += dt) < m.max &&
        m.x > cam.x - 60 &&
        m.x < cam.x + VW + 60 &&
        m.y > cam.y - 60 &&
        m.y < cam.y + VH + 60,
    )
    while (motes.length < 26)
      motes.push({
        x: cam.x + rnd(0, VW),
        y: cam.y + rnd(0, VH),
        ph: rnd(0, 6),
        life: 0,
        max: rnd(3, 7),
        style,
      })
    motes.forEach((m) => {
      m.ph += dt
      if (m.style === 'fireflies' || m.style === 'pollen') {
        m.x += Math.sin(m.ph * 1.3) * 8 * dt
        m.y += Math.cos(m.ph) * 6 * dt
      } else if (m.style === 'spores') {
        m.y -= 7 * dt
        m.x += Math.sin(m.ph) * 5 * dt
      } else {
        m.y += 5 * dt
        m.x += Math.sin(m.ph * 0.7) * 4 * dt
      }
    })
  }

  /* ---------- render ---------- */
  function disk(x, y, r, col, a) {
    g.fillStyle = col
    const R = Math.ceil(r)
    const cx = Math.round(x)
    const cy = Math.round(y)
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > r * r + 0.3) continue
        const px = cx + dx
        const py = cy + dy
        if (a < 1 && (BAYER[py & 3][px & 3] + 0.5) / 16 > a) continue
        g.fillRect(px, py, 1, 1)
      }
  }
  function drawNum(str, x, y, col) {
    ;[...str].forEach((ch, i) => {
      const gl = DIG[ch]
      if (!gl) return
      gl.forEach((row, ry) =>
        [...row].forEach((b, rx) => {
          if (b === '1') {
            g.fillStyle = '#120a18'
            g.fillRect(x + i * 8 + rx * 2 + 1, y + ry * 2 + 1, 2, 2)
            g.fillStyle = col
            g.fillRect(x + i * 8 + rx * 2, y + ry * 2, 2, 2)
          }
        }),
      )
    })
  }
  // The hook's line, from Pip to where it caught (or to the end of a miss).
  function drawHook(cx, cy) {
    const end = P.hook ?? P.hookMiss
    if (!end) return
    const x0 = P.x + P.w / 2 - cx
    const y0 = P.y + P.h / 2 - cy
    const x1 = end.x - cx
    const y1 = end.y - cy
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0))
    g.fillStyle = P.hook ? '#e8d8b0' : 'rgba(232,216,176,.5)'
    for (let i = 0; i <= n; i += 1)
      g.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), 1, 1)
    g.fillStyle = '#5a3a1f'
    g.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 3, 3)
    g.fillStyle = '#d8a070'
    g.fillRect(Math.round(x1) - 1, Math.round(y1) - 1, 1, 1)
  }

  function drawPip(cx, cy) {
    if (P.inv > 0 && Math.floor(P.inv * 20) % 2 && fade <= 0) return
    let s
    if (P.dashT > 0) s = SPR.spin[Math.floor(P.anim * 36) % 8]
    else if (fade > 0) s = SPR.tuck
    else if (P.cling)
      s = Math.floor(P.anim * 6) % 2 && (keys.up || keys.down) ? SPR.crawl : SPR.idle0
    else if (P.ceil) s = Math.floor(P.anim * 6) % 2 && Math.abs(P.vx) > 12 ? SPR.crawl : SPR.idle0
    else if (P.inv > 0.85) s = SPR.tuck
    else if (!P.onGround) s = P.vy < -40 ? SPR.crawl : P.vy > 180 ? SPR.tuck : SPR.idle0
    else if (P.squash > 0) s = SPR.squash
    else if (Math.abs(P.vx) > 12) s = Math.floor(P.anim * 8) % 2 ? SPR.crawl : SPR.idle0
    else s = Math.floor(P.anim * 1.6) % 2 ? SPR.idle1 : SPR.idle0
    const x = Math.round(P.x + P.w / 2 - cx)
    const y = Math.round(P.y + P.h / 2 - cy)
    if (P.dashT > 0) {
      g.globalAlpha = 0.3
      g.drawImage(s, x - 17 - P.face * 9, y - 19)
      g.globalAlpha = 1
    }
    g.save()
    g.translate(x, y)
    if (P.cling) {
      g.rotate(P.cling > 0 ? -Math.PI / 2 : Math.PI / 2)
      if (P.cling < 0) g.scale(-1, 1)
    } else if (P.ceil) g.scale(P.face < 0 ? -1 : 1, -1)
    else if (P.face < 0) g.scale(-1, 1)
    g.drawImage(s, -17, -20)
    g.restore()
  }

  function render(now) {
    const sx = shake > 0 && !RM ? Math.round(rnd(-2, 2)) : 0
    const sy = shake > 0 && !RM ? Math.round(rnd(-1, 1)) : 0
    const cx = Math.round(cam.x) + sx
    const cy = Math.round(cam.y) + sy
    const onScreen = (x, pad) => x > -pad && x < VW + pad
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
    g.drawImage(bgCv, cx, cy, VW, VH, 0, 0, VW, VH)
    if (W.meta.moonbeams && cx < ROOM_W) {
      // moonbeams in the flowerpot
      g.globalCompositeOperation = 'lighter'
      g.fillStyle = 'rgba(255,220,150,.045)'
      ;[
        [0, 16],
        [30, 10],
        [62, 18],
      ].forEach(([o, w]) => {
        const bx = 560 - o - cx
        g.beginPath()
        g.moveTo(bx, -cy)
        g.lineTo(bx + w, -cy)
        g.lineTo(bx - 180 + w, 540 - cy)
        g.lineTo(bx - 180, 540 - cy)
        g.fill()
      })
      g.globalCompositeOperation = 'source-over'
    }
    W.crystals.forEach((c) => {
      const x = c.x - cx
      const y = c.y - cy + Math.round(Math.sin(now / 700 + c.x) * 1)
      if (onScreen(x, 10) && y > -10 && y < VH + 10) g.drawImage(IMG.crystal, x - 2, y - 3)
    })
    g.drawImage(tileCv, cx, cy, VW, VH, 0, 0, VW, VH)
    W.mushrooms.forEach((m) => {
      const x = m.x - cx
      if (onScreen(x, 10)) g.drawImage(IMG.mushG, x - 4, m.y - cy - 6)
    })
    W.signs.forEach((s) => {
      const x = s.x - cx
      if (onScreen(x, 10)) g.drawImage(IMG.sign, x - 4, s.y - cy - 8)
    })
    W.saves.forEach((s, i) => {
      const x = s.x - cx
      const bob = P.onSave === i ? Math.round(Math.sin(now / 120)) : 0
      if (onScreen(x, 12)) g.drawImage(IMG.mush, x - 5, s.y - cy - 8 + bob)
    })
    W.dews.forEach((d) => {
      if (d.taken) return
      const x = d.x - cx
      const y = d.y - cy + Math.round(Math.sin(now / 400 + d.ph) * 1.5)
      if (onScreen(x, 8) && y > -8 && y < VH + 8) g.drawImage(IMG.dew, x - 2, y - 3)
    })
    W.pickups.forEach((p) => {
      if (p.taken || p.hidden) return
      const x = p.x - cx
      const y = p.y - cy + Math.round(Math.sin(now / 350) * 2)
      if (!onScreen(x, 20)) return
      if (p.k === 'grip') {
        disk(x, y, 6, '#0f5a5a', 1)
        for (let yy = -5; yy <= 5; yy++)
          for (let xx = -5; xx <= 5; xx++) {
            const q = (xx * xx + yy * yy) / 25
            if (q <= 1) {
              g.fillStyle = dith(
                ['#0f5a5a', '#1f8a7a', '#3fd0c0', '#86f0d8', '#e0fff8'],
                1 - q * 0.7 + (xx < 0 && yy < 0 ? 0.2 : -0.1),
                x + xx,
                y + yy,
              )
              g.fillRect(x + xx, y + yy, 1, 1)
            }
          }
        for (let i = 0; i < 4; i++) {
          const a = now / 500 + i * 1.57
          g.fillStyle = '#c8fff4'
          g.fillRect(Math.round(x + Math.cos(a) * 10), Math.round(y + Math.sin(a) * 5), 1, 1)
        }
      } else if (p.k === 'heart') g.drawImage(IMG.heartBig, x - 4, y - 4)
      else if (p.k === 'acorn') g.drawImage(IMG.acorn, x - 5, y - 6)
      else {
        const img = IMG[p.k]
        g.drawImage(img, x - (img.width >> 1), y - (img.height >> 1))
      }
    })
    W.ants.forEach((a) => {
      if (!a.alive) return
      const x = Math.round(a.x + a.w / 2 - cx)
      const y = Math.round(a.y + a.h - cy)
      if (!onScreen(x, 20)) return
      const sp = a.hurt > 0 ? ANTS[2] : ANTS[Math.floor(now / 140) % 2]
      g.save()
      g.translate(x, y)
      if (a.dir < 0) g.scale(-1, 1)
      g.drawImage(sp, -10, -11)
      g.restore()
    })
    W.crows.forEach((c) => {
      if (!c.alive) return
      const x = Math.round(c.x + c.w / 2 - cx)
      const y = Math.round(c.y + c.h - cy)
      if (!onScreen(x, 40)) return
      const sp = c.hurt > 0 && Math.floor(c.hurt * 20) % 2 ? IMG.crowHurt : IMG.crow
      g.save()
      g.translate(x, y)
      if (c.dir > 0) g.scale(-1, 1)
      g.drawImage(sp, -16, -24, 32, 24)
      g.restore()
    })
    // particles behind Pip
    particles.forEach((p) => {
      const u = p.life / p.max
      const x = p.x - cx
      const y = p.y - cy
      if (p.k === 'dust') {
        const C = ['#d8c7a2', '#a8927a', '#75634f']
        disk(x, y, p.r * (1 - u * 0.4), C[Math.min(2, Math.floor(u * 3))], 1 - u)
      }
      if (p.k === 'line') {
        g.fillStyle = u < 0.5 ? '#ffe8b0' : '#c98a5a'
        const L = Math.round(p.len * (1 - u))
        g.fillRect(Math.round(p.dir > 0 ? x - L : x), Math.round(y), L, 1)
      }
    })
    drawHook(cx, cy)
    drawPip(cx, cy)
    g.drawImage(waterCv, cx, cy, VW, VH, 0, 0, VW, VH)
    particles.forEach((p) => {
      const u = p.life / p.max
      const x = Math.round(p.x - cx)
      const y = Math.round(p.y - cy)
      if (p.k === 'spark') {
        const C = ['#ffffff', '#fff0a0', '#ffb347', '#e8553a']
        g.fillStyle = C[Math.min(3, Math.floor(u * 4))]
        g.fillRect(x, y, 1, 1)
        g.fillRect(Math.round((p.x + p.px) / 2 - cx), Math.round((p.y + p.py) / 2 - cy), 1, 1)
      }
      if (p.k === 'shard') {
        g.fillStyle = u < 0.5 ? '#ffffff' : '#fff0c0'
        const n = Math.hypot(p.vx, p.vy) || 1
        for (let i = 0; i < 4; i++)
          g.fillRect(Math.round(x - (p.vx / n) * i), Math.round(y - (p.vy / n) * i), 1, 1)
      }
      if (p.k === 'slime') {
        g.fillStyle = '#6fd1b8'
        if (p.splat) g.fillRect(x - 1, y, 3, 1)
        else {
          g.fillRect(x, y, 2, 2)
          g.fillStyle = '#d8fff2'
          g.fillRect(x, y, 1, 1)
        }
      }
      if (p.k === 'debris') {
        g.fillStyle = p.c
        g.fillRect(x, y, 2, 2)
      }
      if (p.k === 'twinkle') {
        g.fillStyle = p.c || '#e8f6ff'
        g.fillRect(x, y, 1, 1)
        if (u < 0.5) {
          g.fillRect(x - 1, y, 3, 1)
          g.fillRect(x, y - 1, 1, 3)
        }
      }
      if (p.k === 'ring') {
        const r = 3 + u * 28
        g.fillStyle = u < 0.4 ? '#fff6d0' : u < 0.7 ? '#ffc56a' : '#e8743a'
        const n = Math.ceil(r * 6.3)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283
          const px = Math.round(x + Math.cos(a) * r)
          const py = Math.round(y + Math.sin(a) * r * 0.8)
          if ((BAYER[py & 3][px & 3] + 0.5) / 16 > (1 - u) * 1.1) continue
          g.fillRect(px, py, 1, 1)
        }
      }
    })
    motes.forEach((m) => {
      const x = Math.round(m.x - cx)
      const y = Math.round(m.y - cy)
      const f = 0.5 + 0.5 * Math.sin(m.ph * 3)
      const fly = m.style === 'fireflies'
      g.fillStyle = fly ? (f > 0.4 ? '#ffe58a' : '#8a7a40') : MOTE_COLOR[m.style]
      if (!fly || f > 0.2) g.fillRect(x, y, 1, 1)
    })
    // darkness, with holes cut around every light
    const darkA = 1 - amb
    if (darkA > 0.02) {
      dk.globalCompositeOperation = 'source-over'
      dk.clearRect(0, 0, VW, VH)
      dk.fillStyle = `rgba(6,6,18,${darkA.toFixed(3)})`
      dk.fillRect(0, 0, VW, VH)
      dk.globalCompositeOperation = 'destination-out'
      const lights = [[P.x + P.w / 2, P.y + P.h / 2, 72]]
      W.crystals.forEach((c) => lights.push([c.x, c.y, 44]))
      W.saves.forEach((s) => lights.push([s.x, s.y - 6, 40]))
      W.mushrooms.forEach((m) => lights.push([m.x, m.y - 4, 30]))
      W.pickups.forEach((p) => {
        if (!p.taken && !p.hidden) lights.push([p.x, p.y, 64])
      })
      W.dews.forEach((d) => {
        if (!d.taken) lights.push([d.x, d.y, 14])
      })
      if (glow > 0) lights.push([glowAt.x, glowAt.y, 70 * glow])
      lights.forEach(([lx, ly, r]) => {
        const x = lx - cx
        const y = ly - cy
        if (x < -r || x > VW + r || y < -r || y > VH + r) return
        const gr = dk.createRadialGradient(x, y, 0, x, y, r)
        gr.addColorStop(0, 'rgba(0,0,0,1)')
        gr.addColorStop(0.55, 'rgba(0,0,0,.55)')
        gr.addColorStop(1, 'rgba(0,0,0,0)')
        dk.fillStyle = gr
        dk.fillRect(x - r, y - r, r * 2, r * 2)
      })
      g.drawImage(dark, 0, 0)
    }
    g.globalCompositeOperation = 'lighter'
    const tint = (x, y, r, c) => {
      x -= cx
      y -= cy
      if (x < -r || x > VW + r || y < -r || y > VH + r) return
      const gr = g.createRadialGradient(x, y, 0, x, y, r)
      gr.addColorStop(0, c)
      gr.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = gr
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    W.crystals.forEach((c) => tint(c.x, c.y, 26, 'rgba(60,200,180,.22)'))
    W.mushrooms.forEach((m) => tint(m.x, m.y - 4, 18, 'rgba(80,220,190,.18)'))
    W.saves.forEach((s) => tint(s.x, s.y - 5, 20, 'rgba(240,100,170,.2)'))
    W.pickups.forEach((p) => {
      if (!p.taken && !p.hidden)
        tint(
          p.x,
          p.y,
          30,
          p.k === 'grip'
            ? 'rgba(80,230,200,.3)'
            : p.k === 'heart'
              ? 'rgba(255,90,120,.28)'
              : 'rgba(255,200,80,.32)',
        )
    })
    particles.forEach((p) => {
      if (p.k === 'spark' || p.k === 'twinkle') {
        g.fillStyle = 'rgba(255,170,70,.18)'
        g.fillRect(Math.round(p.x - cx) - 1, Math.round(p.y - cy) - 1, 3, 3)
      }
    })
    if (glow > 0)
      tint(
        glowAt.x,
        glowAt.y,
        40 + 20 * (1 - glow),
        `rgba(255,210,140,${(0.35 * glow).toFixed(3)})`,
      )
    motes.forEach((m) => {
      if (m.style === 'fireflies' && Math.sin(m.ph * 3) > 0.2) {
        g.fillStyle = 'rgba(255,230,140,.16)'
        g.fillRect(Math.round(m.x - cx) - 1, Math.round(m.y - cy) - 1, 3, 3)
      }
    })
    g.globalCompositeOperation = 'source-over'
    if (glow > 0.8 && !RM) {
      g.fillStyle = 'rgba(255,255,255,.22)'
      g.fillRect(0, 0, VW, VH)
    }
    if (fade > 0) {
      g.fillStyle = `rgba(8,6,16,${clamp(1 - fade / 0.9, 0, 1) * 0.95})`
      g.fillRect(0, 0, VW, VH)
    }
    if (debug) {
      g.strokeStyle = '#ff4fa3'
      g.lineWidth = 1
      g.strokeRect(Math.round(P.x - cx) + 0.5, Math.round(P.y - cy) + 0.5, P.w - 1, P.h - 1)
      g.strokeStyle = '#ffd27a'
      W.ants.forEach((a) => {
        if (a.alive)
          g.strokeRect(Math.round(a.x - cx) + 0.5, Math.round(a.y - cy) + 0.5, a.w - 1, a.h - 1)
      })
      g.strokeStyle = '#8fe0ff'
      rooms().forEach((_, i) =>
        g.strokeRect(roomX(i) - cx + 0.5, roomY(i) - cy + 0.5, ROOM_W, ROOM_H),
      )
    }
    // HUD: hearts, dew, grip, mini map
    for (let i = 0; i < P.maxHearts; i++)
      g.drawImage(i < P.hearts ? IMG.heart : IMG.heartE, 8 + i * 10, 8)
    g.drawImage(IMG.dew, 9, 21)
    drawNum(`${P.dew}/${W.dews.length}`, 18, 21, '#e8f6ff')
    let hx = 8
    if (P.hasGrip) {
      g.fillStyle = '#120a18'
      g.fillRect(hx, 35, 11, 7)
      g.fillStyle = '#4f9a44'
      g.fillRect(hx + 1, 36, 9, 5)
      g.fillStyle = '#b0ef7a'
      g.fillRect(hx + 2, 36, 3, 1)
      g.fillRect(hx + 6, 38, 2, 1)
      hx += 14
    }
    // the map's tricks, once found
    W.meta.tricks.forEach((k) => {
      const has = { roll: P.canRoll, hook: P.hasHook, vial: P.hasVial, cap: P.hasCap }[k]
      if (!has) return
      g.drawImage(IMG[k], hx, 34, IMG[k].width, IMG[k].height)
      hx += IMG[k].width + 4
    })
    // mini map: one cell per room
    const { cols } = W.meta
    const mx = VW - 8 - cols * 22
    const my = 8
    rooms().forEach((rm, i) => {
      const x = mx + (i % cols) * 22
      const y = my + Math.floor(i / cols) * 16
      g.fillStyle = '#120a18'
      g.fillRect(x - 1, y - 1, 22, 16)
      g.fillStyle = visited[i] ? THEMES[rm.theme].hud : '#1c1c26'
      g.fillRect(x, y, 20, 14)
      if (i === curRoom) {
        g.fillStyle = '#fff0c4'
        g.fillRect(x, y, 20, 1)
        g.fillRect(x, y + 13, 20, 1)
        g.fillRect(x, y, 1, 14)
        g.fillRect(x + 19, y, 1, 14)
      }
    })
    const pi = roomAt(P.x + P.w / 2, P.y + P.h / 2)
    const fx = (P.x + P.w / 2 - roomX(pi)) / ROOM_W
    const fy = (P.y + P.h / 2 - roomY(pi)) / ROOM_H
    if (Math.floor(now / 250) % 2) {
      g.fillStyle = '#ff6a4a'
      g.fillRect(
        mx + (pi % cols) * 22 + 1 + Math.round(fx * 17),
        my + Math.floor(pi / cols) * 16 + 1 + Math.round(fy * 11),
        2,
        2,
      )
    }
    sctx.drawImage(low, 0, 0, VW * SC, VH * SC)
  }

  function drawOverview() {
    if (!ovx) return
    ovx.imageSmoothingEnabled = false
    ovx.drawImage(ovBase, 0, 0, overview.width, overview.height)
    const s = overview.width / W.tw / TS
    ovx.fillStyle = 'rgba(0,0,0,.6)'
    for (let c = 1; c < W.meta.cols; c++) ovx.fillRect(c * ROOM_W * s - 1, 0, 2, overview.height)
    for (let r = 1; r < W.meta.rows; r++) ovx.fillRect(0, r * ROOM_H * s - 1, overview.width, 2)
    W.dews.forEach((d) => {
      if (!d.taken) {
        ovx.fillStyle = MAP_MARKS.dew
        ovx.fillRect(d.x * s - 2, d.y * s - 2, 4, 4)
      }
    })
    W.saves.forEach((sv) => {
      ovx.fillStyle = MAP_MARKS.save
      ovx.fillRect(sv.x * s - 3, sv.y * s - 7, 6, 6)
    })
    W.pickups.forEach((p) => {
      if (!p.taken && !p.hidden) {
        ovx.fillStyle = MAP_MARKS.pickup
        ovx.fillRect(p.x * s - 4, p.y * s - 4, 8, 8)
      }
    })
    W.ants.forEach((a) => {
      if (a.alive) {
        ovx.fillStyle = '#d94a3a'
        ovx.fillRect((a.x + a.w / 2) * s - 3, (a.y + a.h / 2) * s - 3, 6, 6)
      }
    })
    W.crows.forEach((c) => {
      if (c.alive) {
        ovx.fillStyle = '#d94a3a'
        ovx.fillRect((c.x + c.w / 2) * s - 5, (c.y + c.h / 2) * s - 5, 10, 10)
      }
    })
    ovx.strokeStyle = '#ffffff'
    ovx.lineWidth = 2
    ovx.strokeRect(cam.x * s + 1, cam.y * s + 1, VW * s - 2, VH * s - 2)
    ovx.fillStyle = '#ff6a4a'
    ovx.beginPath()
    ovx.arc((P.x + P.w / 2) * s, (P.y + P.h / 2) * s, 5, 0, 7)
    ovx.fill()
    ovx.strokeStyle = '#120a18'
    ovx.lineWidth = 1.5
    ovx.stroke()
  }

  /* ---------- loop ---------- */
  let last = performance.now()
  let acc = 0
  let rd = 0
  let raf = 0
  function frame(now) {
    const dtR = Math.min(0.1, (now - last) / 1000)
    last = now
    if (ui.phase === 'play' && !ui.paused && !document.hidden) {
      if (hitStop > 0) hitStop -= dtR
      else {
        acc += dtR
        while (acc >= 1 / 120 && ui.phase === 'play') {
          step(1 / 120)
          updateParticles(1 / 120)
          acc -= 1 / 120
        }
      }
      shake = Math.max(0, shake - dtR)
      glow = Math.max(0, glow - dtR * 3)
      if (bannerT > 0) {
        bannerT -= dtR
        if (bannerT <= 0) setUi({ banner: null })
      }
      if (roomT > 0) {
        roomT -= dtR
        if (roomT <= 0) setUi({ roomShown: false })
      }
    }
    render(now)
    drawOverview()
    if ((rd += dtR) > 0.1) {
      rd = 0
      if (ui.phase !== 'title') {
        const r = rooms()[roomAt(P.x + P.w / 2, P.y + P.h / 2)]
        setUi({
          readout: `room ${r.label} · pip x ${Math.round(P.x * SC)}, y ${Math.round(P.y * SC)} px · camera ${Math.round(cam.x * SC)}, ${Math.round(cam.y * SC)} px`,
        })
      }
    }
    raf = requestAnimationFrame(frame)
  }

  function start() {
    reset()
    clearKeys()
    acc = 0
    bannerT = 0
    setUi({ ...INITIAL_UI, phase: 'play', readout: ui.readout })
    showRoom(curRoom)
    audio.resume()
    screen.focus()
  }
  const togglePause = () => {
    if (ui.phase === 'play') setUi({ paused: !ui.paused })
  }

  const onBlur = () => clearKeys()
  window.addEventListener('blur', onBlur)
  reset()
  raf = requestAnimationFrame(frame)

  return {
    start,
    togglePause,
    press: (k) => {
      if (ui.phase === 'title') start()
      press(k)
    },
    release,
    keyDown(e) {
      if (ui.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault()
        start()
        return
      }
      if (ui.phase === 'win' && e.code === 'Enter') {
        e.preventDefault()
        start()
        return
      }
      if (ui.phase !== 'play') return
      if (e.code === 'KeyP' || e.code === 'Escape') {
        e.preventDefault()
        togglePause()
        return
      }
      const k = KEYS[e.code]
      if (!k) return
      e.preventDefault()
      if (e.repeat) return
      press(k)
      // up hops too, unless Pip is clinging (then it climbs) or on a ceiling
      if ((e.code === 'KeyW' || e.code === 'ArrowUp') && !P.cling && !P.ceil) press('jump')
    },
    keyUp(e) {
      const k = KEYS[e.code]
      if (!k) return
      release(k)
      if (e.code === 'KeyW' || e.code === 'ArrowUp') release('jump')
    },
    setMuted: (value) => audio.setMuted(value),
    setDebug: (value) => {
      debug = value
    },
    destroy() {
      cancelAnimationFrame(raf)
      window.removeEventListener('blur', onBlur)
      audio.close()
    },
  }
}
