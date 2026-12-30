import { useId } from 'react'
import { LEGEND, ROOM_H, ROOM_W, SC } from '@/games/engine/pixels'
import { roomTitle } from '@/games/engine/world'

// The whole map under the game (3 x 1 or 3 x 3 rooms). The canvas is drawn by
// the engine every frame and sized by it to the map; the white box is the
// viewport and follows Pip.
export function WorldMap({ canvasRef, map }) {
  const headingId = useId()
  const shape = map.rows === 1 ? 'side by side' : `in a ${map.cols} × ${map.rows} grid`
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-12 rounded-lg border-2 border-line bg-surface px-24 py-20"
    >
      <h2 id={headingId} className="m-0 text-label">
        World map
      </h2>
      <p className="m-0 text-caption text-ink-muted">
        {map.name}: {map.rooms.length} rooms {shape}, each {ROOM_W * SC} × {ROOM_H * SC} px. the
        white box is what you see, and it follows pip.
      </p>
      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={810}
          height={240}
          role="img"
          aria-label={`Live world map of ${map.name}`}
          className="block h-auto w-full min-w-[560px] rounded-sm [image-rendering:pixelated]"
        />
        <ol className="m-0 mt-8 grid min-w-[560px] list-none grid-cols-3 gap-12 p-0">
          {map.rooms.map((room) => (
            <li key={room.name} className="min-w-0">
              <span className="block font-mono text-mono-sm font-semibold">{roomTitle(room)}</span>
              <span className="font-mono text-caption text-ink-muted">{room.blurb}</span>
            </li>
          ))}
        </ol>
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-x-16 gap-y-6 p-0 text-caption text-ink-muted">
        {LEGEND.map(({ label, color }) => (
          <li key={label} className="flex items-center gap-6">
            {/* The swatch is the map's own pixel color, so it is set from the game palette. */}
            <i
              aria-hidden="true"
              className="inline-block size-12 rounded-[3px]"
              style={{ background: color }}
            />
            {label}
          </li>
        ))}
      </ul>
    </section>
  )
}
