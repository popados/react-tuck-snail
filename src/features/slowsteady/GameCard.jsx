'use client'

import { useState } from 'react'
import { SlowSteadyGame } from '@/features/slowsteady/SlowSteadyGame'

export const SLOW_STEADY_THUMB = '/games/slow-and-steady-thumb.png'

// Slow & Steady on the Games page. The thumbnail is the play button: pressing
// it swaps in the game, already started. "put it away" goes back to the
// thumbnail (and stops the game).
export function GameCard() {
  const [playing, setPlaying] = useState(false)

  return (
    <section
      aria-labelledby="h-slow-steady"
      className="flex min-w-0 flex-col gap-16 rounded-lg border-2 border-line bg-surface px-24 py-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-12">
        <div className="flex flex-col gap-4">
          <h2 id="h-slow-steady" className="m-0 text-label">
            Slow &amp; Steady
          </h2>
          <p className="m-0 text-caption text-ink-muted">
            a little pixel garden to crawl through. find the golden acorn, at your own pace.
          </p>
        </div>
        {playing && (
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="min-h-[44px] cursor-pointer rounded-[12px] border-2 border-line bg-canvas px-12 text-note text-ink"
          >
            put it away
          </button>
        )}
      </div>

      {playing ? (
        <SlowSteadyGame autoStart />
      ) : (
        <button
          type="button"
          aria-label="play Slow & Steady"
          onClick={() => setPlaying(true)}
          className="group relative mx-auto block w-full max-w-[900px] cursor-pointer overflow-hidden rounded-lg border-2 border-term-edge bg-term-bg p-0 leading-none"
        >
          <img
            src={SLOW_STEADY_THUMB}
            alt=""
            width={900}
            height={700}
            className="block aspect-[900/700] h-auto w-full [image-rendering:pixelated]"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-term-bg/40 group-hover:bg-term-bg/20">
            <span className="rounded-sm border-2 border-term-tuck bg-term-bar px-20 py-12 font-mono text-mono text-term-text">
              play
            </span>
          </span>
        </button>
      )}
    </section>
  )
}
