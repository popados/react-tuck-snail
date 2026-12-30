const BUTTON =
  'h-[56px] w-[64px] touch-none cursor-pointer rounded-md border-2 border-line bg-surface font-mono text-mono text-ink select-none'

// On-screen buttons for touch screens (hidden when there is a mouse). Holding
// a button holds the key.
export function TouchControls({ onPress, onRelease, hook = false }) {
  const hold = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault()
      onPress(key)
    },
    onPointerUp: () => onRelease(key),
    onPointerCancel: () => onRelease(key),
    onPointerLeave: () => onRelease(key),
  })
  return (
    <div
      role="group"
      aria-label="Touch controls"
      className="hidden w-full max-w-[900px] justify-between gap-12 self-center pointer-coarse:flex"
    >
      <div className="flex gap-12">
        <button type="button" aria-label="crawl left" className={BUTTON} {...hold('left')}>
          &#9664;
        </button>
        <button type="button" aria-label="crawl right" className={BUTTON} {...hold('right')}>
          &#9654;
        </button>
      </div>
      <div className="flex gap-12">
        {hook && (
          <button type="button" className={BUTTON} {...hold('hook')}>
            hook
          </button>
        )}
        <button type="button" className={BUTTON} {...hold('dash')}>
          spin
        </button>
        <button type="button" className={BUTTON} {...hold('jump')}>
          hop
        </button>
      </div>
    </div>
  )
}
