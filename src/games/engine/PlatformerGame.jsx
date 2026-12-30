'use client'

import { useEffect, useRef, useState } from 'react'
import { createPlatformer, INITIAL_UI } from '@/games/engine/engine'
import { Overlay, PausedScreen, TitleScreen, WinScreen } from '@/games/engine/GameScreens'
import { TouchControls } from '@/games/engine/TouchControls'
import { roomTitle } from '@/games/engine/world'
import { WorldMap } from '@/games/engine/WorldMap'

const UI_BUTTON =
  'min-h-[44px] cursor-pointer rounded-[12px] border-2 border-line bg-canvas px-12 text-note text-ink'

// One of the pixel garden games (a game definition from src/games/<game>/game.js):
// the game frame with its screens, touch buttons, a control strip and the live
// world map. The canvas game runs in engine.js; this component only draws what
// goes around it. autoStart skips the title screen.
export function PlatformerGame({ game, autoStart = false }) {
  const { map } = game
  const screenRef = useRef(null)
  const mapRef = useRef(null)
  const engine = useRef(null)
  const [ui, setUi] = useState(INITIAL_UI)
  const [muted, setMuted] = useState(false)
  const [debug, setDebug] = useState(false)

  useEffect(() => {
    const running = createPlatformer({
      screen: screenRef.current,
      overview: mapRef.current,
      onChange: setUi,
      map,
    })
    engine.current = running
    if (autoStart) running?.start()
    return () => {
      running?.destroy()
      engine.current = null
    }
  }, [autoStart, map])

  const start = () => engine.current?.start()
  const focusScreen = () => screenRef.current?.focus()
  const room = ui.room === null ? '' : roomTitle(map.rooms[ui.room])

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
          aria-label={`${game.title} game screen`}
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
        {ui.phase === 'title' && <TitleScreen title={game.title} map={map} onStart={start} />}
        {ui.phase === 'win' && (
          <WinScreen title={game.winTitle} result={ui.result} onAgain={start} />
        )}
        {ui.phase === 'play' && ui.paused && <PausedScreen />}
      </div>

      <TouchControls
        onPress={(k) => engine.current?.press(k)}
        onRelease={(k) => engine.current?.release(k)}
        hook={map.tricks.includes('hook')}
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

      <WorldMap canvasRef={mapRef} map={map} />
    </div>
  )
}
