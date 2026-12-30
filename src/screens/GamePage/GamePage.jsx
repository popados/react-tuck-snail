'use client'

import Link from 'next/link'
import { gameBySlug } from '@/games'
import { PlatformerGame } from '@/games/engine/PlatformerGame'

// One game on its own page, under Games. slug picks it from src/games.
export function GamePage({ slug }) {
  const game = gameBySlug(slug)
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
          <h1 className="m-0 text-heading min-[821px]:text-title">{game.title}</h1>
          <p className="m-0 text-note text-ink-muted">{game.page}</p>
        </div>
        <PlatformerGame game={game} />
      </main>
    </div>
  )
}
