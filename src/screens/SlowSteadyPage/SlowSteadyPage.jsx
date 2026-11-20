'use client'

import Link from 'next/link'
import { SlowSteadyGame } from '@/features/slowsteady/SlowSteadyGame'

// Slow & Steady: a three-room pixel garden. Pip the snail crawls, hops and
// spins through it to find the golden acorn.
export function SlowSteadyPage() {
  return (
    <div>
      <main className="mx-auto flex max-w-page flex-col gap-24 px-16 pt-24 pb-48 min-[821px]:px-32">
        <div className="flex flex-col gap-6">
          <Link
            href="/games"
            className="inline-flex min-h-[44px] items-center self-start text-note"
          >
            &larr; back to games
          </Link>
          <h1 className="m-0 text-heading min-[821px]:text-title">Slow &amp; Steady</h1>
          <p className="m-0 text-note text-ink-muted">
            a little pixel garden. take it slow. the game waits whenever you pause.
          </p>
        </div>
        <SlowSteadyGame />
      </main>
    </div>
  )
}
