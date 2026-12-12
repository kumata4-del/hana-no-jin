import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { type Game, type Side, subtotal } from './game'
import { cards } from './cards'
import { type Position, layout, lanes, center, createBoard } from './board'
import { CardFace, vars } from './ui'
import { Mountain, CloudMoon, CloudRain, Snowflake } from 'lucide-react'

export function Playfield({
  g,
  onView,
  children,
}: {
  g: Game
  onView: (u: Position) => void
  children: ReactNode
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const board = useRef<ReturnType<typeof createBoard> | null>(null)
  const [dim, resize] = useState({ w: 0, h: 0, compact: false })
  const [hover, setHover] = useState<number | null>(null)
  const [flat, fallback] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight,
        compact = window.matchMedia(
          '(max-width:820px) and (min-height:581px), (max-aspect-ratio: 11/10)'
        ).matches
      resize((prev) =>
        prev.w === w && prev.h === h && prev.compact === compact ? prev : { w, h, compact }
      )
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const season = g.players[0].s
  useLayoutEffect(() => {
    const canvas = ref.current!
    if (!dim.w || !dim.h) return
    try {
      board.current = createBoard(canvas, dim.compact, `season_prop_${season}`)
      fallback(false)
    } catch {
      fallback(true)
    }
    const lost = (e: Event) => {
      e.preventDefault()
      fallback(true)
    }
    const restored = () => resize((prev) => ({ ...prev }))
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
      board.current?.stop()
      board.current = null
    }
  }, [dim, season])
  const poses = dim.h ? layout(g, dim.w / dim.h, dim.compact) : []
  useEffect(() => board.current?.sync(g, poses, hover), [g, dim, hover])
  const rowStatus = (s: Side, i: number) => {
    const row = lanes[i][1],
      l = g.players[s][row]
    const Symbol = row === '天' ? CloudMoon : Mountain,
      Weather = row === '天' ? CloudRain : Snowflake
    return (
      <div
        key={i}
        className={'lane ' + (g.weather[row] ? 'frozen' : '')}
        style={{ top: center(i) * 100 + '%' }}
      >
        <span className="lane-name">
          {g.weather[row] ? <Weather /> : <Symbol />}
          {row}
        </span>
        <span className="lane-points">
          {subtotal(g, s, row)}
          {(l.doubled || l.boost > 0) && (
            <small>
              {l.boost ? '+' + l.boost : ''}
              {l.doubled ? ' ×2' : ''}
            </small>
          )}
        </span>
      </div>
    )
  }
  return (
    <div className={'arena ' + (flat ? 'flat' : '')}>
      <canvas ref={ref} aria-label="花札の立体盤面" />
      {lanes.map(([s], i) => rowStatus(s, i))}
      {poses.map((c) => (
        <button
          key={c.uid}
          className="board-hit"
          aria-label={(c.side ? '相手' : '自分') + 'の' + cards[c.id].name + ' 戦力' + c.points}
          style={vars({
            left: c.x * 100 + '%',
            top: c.y * 100 + '%',
            width: ((c.w / dim.w) * dim.h) / 10 + '%',
            height: c.h / 10 + '%',
          })}
          onMouseEnter={() => setHover(c.uid)}
          onMouseLeave={() => setHover(null)}
          onFocus={() => setHover(c.uid)}
          onBlur={() => setHover(null)}
          onClick={() => {
            setHover(null)
            onView(c)
          }}
        >
          {flat && (
            <>
              <CardFace id={c.id} />
              <b className="power">{c.points}</b>
            </>
          )}
        </button>
      ))}
      {children}
    </div>
  )
}
