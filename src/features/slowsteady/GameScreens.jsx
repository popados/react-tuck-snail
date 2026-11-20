import { cx } from '@/lib/faces'

const SCREEN =
  'absolute inset-0 flex flex-col items-center justify-center gap-16 bg-term-bg/85 p-[6%] text-center font-mono text-term-text'
const BUTTON =
  'min-h-[44px] cursor-pointer rounded-sm border-2 border-term-tuck bg-term-bar px-20 font-mono text-mono text-term-text hover:bg-term-bg focus-visible:outline-term-text'

const CONTROLS = [
  ['arrows / a d', 'crawl'],
  ['space / z / w', 'hop (hold for higher)'],
  ['x / j / shift', 'spin dash'],
  ['down + hop', 'drop through a leaf'],
  ['p / esc', 'pause'],
]

export function TitleScreen({ onStart }) {
  return (
    <div className={SCREEN}>
      <h2 className="m-0 text-heading text-term-tuck min-[821px]:text-title">Slow &amp; Steady</h2>
      <p className="m-0 max-w-[46ch] text-mono-sm max-sm:hidden">
        pip has lost the golden acorn somewhere in the garden. crawl through three rooms, earn slime
        grip, and spin through anything in the way.
      </p>
      <dl className="m-0 grid grid-cols-[auto_auto] gap-x-16 gap-y-2 text-left text-mono-sm max-sm:hidden">
        {CONTROLS.map(([key, does]) => (
          <div key={key} className="contents">
            <dt className="text-term-tuck">{key}</dt>
            <dd className="m-0">{does}</dd>
          </div>
        ))}
      </dl>
      <button type="button" onClick={onStart} className={BUTTON}>
        start · enter
      </button>
    </div>
  )
}

export function WinScreen({ result, onAgain }) {
  return (
    <div className={SCREEN}>
      <h2 className="m-0 text-heading text-term-tuck min-[821px]:text-title">Acorn found</h2>
      <p className="m-0 text-mono-sm">{result}</p>
      <p className="m-0 text-mono-sm text-term-dim">slow counts. you got there.</p>
      <button type="button" onClick={onAgain} className={BUTTON}>
        play again
      </button>
    </div>
  )
}

export function PausedScreen() {
  return (
    <div className={SCREEN}>
      <h2 className="m-0 text-heading text-term-tuck">Paused</h2>
      <p className="m-0 text-mono-sm">press p or esc to keep crawling.</p>
    </div>
  )
}

// Room names, sign hints and pickup banners, laid over the canvas. Fades are
// off for reduced motion.
export function Overlay({ shown, className, children }) {
  return (
    <div
      aria-hidden={!shown}
      className={cx(
        'pointer-events-none absolute inset-x-0 px-[8%] text-center font-mono text-term-text transition-opacity duration-300 motion-reduce:transition-none',
        shown ? 'opacity-100' : 'opacity-0',
        className,
      )}
    >
      {children}
    </div>
  )
}
