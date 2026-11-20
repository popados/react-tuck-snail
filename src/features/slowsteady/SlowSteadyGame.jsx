'use client'

import { useEffect, useRef, useState } from 'react'
import { createSlowSteady, INITIAL_UI } from '@/features/slowsteady/engine'
import { Overlay, PausedScreen, TitleScreen, WinScreen } from '@/features/slowsteady/GameScreens'
import { ROOMS } from '@/features/slowsteady/pixels'
import { TouchControls } from '@/features/slowsteady/TouchControls'
import { WorldMap } from '@/features/slowsteady/WorldMap'

const UI_BUTTON =
  'min-h-[44px] cursor-pointer rounded-[12px] border-2 border-line bg-canvas px-12 text-note text-ink'

// Slow & Steady, the garden metroidvania: the game frame with its screens,
// touch buttons, a control strip and the live world map. The canvas game runs
// in engine.js; this component only draws what goes around it. autoStart skips
// the title screen (for when the player already pressed play).
export function SlowSteadyGame({ autoStart = false }) {
  const screenRef = useRef(null)
  const mapRef = useRef(null)
  const engine = useRef(null)
  const [ui, setUi] = useState(INITIAL_UI)
  const [muted, setMuted] = useState(false)
  const [debug, setDebug] = useState(false)

  useEffect(() => {
    const game = createSlowSteady({
      screen: screenRef.current,
      overview: mapRef.current,
      onChange: setUi,
    })
    engine.current = game
    if (autoStart) game?.start()
    return () => {
      game?.destroy()
      engine.current = null
    }
  }, [autoStart])

  const start = () => engine.current?.start()
  const focusScreen = () => screenRef.current?.focus()
  const room = ui.room === null ? '' : `${ui.room + 1} · ${ROOMS[ui.room].name}`

  return (
    <div className="flex flex-col gap-16">
      {/* Keys are read here, not on the window, so the rest of the page keeps them. */}
      <div
        className="relative mx-auto aspect-[900/700] w-full max-w-[900px] overflow-hidden rounded-lg border-2 border-term-edge bg-term-bg select-none"
        onKeyDown={(e) => engine.current?.keyDown(e)}
        onKeyUp={(e) => engine.current?.keyUp(e)}
        onPointerDown={focusScreen}
      >
        <canvas
          ref={screenRef}
          width={900}
          height={700}
          tabIndex={0}
          aria-label="Slow and Steady game screen"
          className="block size-full [image-rendering:pixelated] focus-visible:outline-term-text focus-visible:-outline-offset-4"
        />
        <Overlay shown={ui.roomShown} className="top-[10%] text-mono-sm sm:text-mono-lg">
          {room}
        </Overlay>
        <Overlay shown={Boolean(ui.banner)} className="top-[36%] flex flex-col gap-6">
          <b className="text-mono sm:text-mono-lg text-term-tuck">{ui.banner?.title}</b>
          <span className="text-mono-sm">{ui.banner?.sub}</span>
        </Overlay>
        <Overlay shown={Boolean(ui.hint)} className="bottom-[5%] text-mono-sm">
          {ui.hint}
        </Overlay>
        <p className="sr-only" aria-live="polite">
          {[ui.roomShown && room, ui.banner && `${ui.banner.title}. ${ui.banner.sub}`]
            .filter(Boolean)
            .join('. ')}
        </p>
        {ui.phase === 'title' && <TitleScreen onStart={start} />}
        {ui.phase === 'win' && <WinScreen result={ui.result} onAgain={start} />}
        {ui.phase === 'play' && ui.paused && <PausedScreen />}
      </div>

      <TouchControls
        onPress={(k) => engine.current?.press(k)}
        onRelease={(k) => engine.current?.release(k)}
      />

      <div className="mx-auto flex w-full max-w-[900px] flex-wrap items-center justify-between gap-x-16 gap-y-8">
        <span className="font-mono text-mono-sm text-ink-muted tabular-nums">{ui.readout}</span>
        <div className="flex flex-wrap items-center gap-8">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-6 text-note text-ink-muted">
            <input
              type="checkbox"
              checked={debug}
              onChange={(e) => {
                setDebug(e.target.checked)
                engine.current?.setDebug(e.target.checked)
                focusScreen()
              }}
            />
            hitboxes and bounds
          </label>
          <button
            type="button"
            aria-pressed={!muted}
            onClick={() => {
              setMuted(!muted)
              engine.current?.setMuted(!muted)
            }}
            className={UI_BUTTON}
          >
            {muted ? 'sound off' : 'sound on'}
          </button>
          <button type="button" onClick={start} className={UI_BUTTON}>
            restart
          </button>
        </div>
      </div>

      <WorldMap canvasRef={mapRef} />
    </div>
  )
}
