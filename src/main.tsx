import { useEffect, useState, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Volume2,
  VolumeX,
  Settings,
  BookOpen,
  Layers,
  BookOpenText,
  ChevronLeft,
  Trophy,
  GalleryVerticalEnd,
  RotateCcw,
  Check,
} from 'lucide-react'
import { assetUrl } from './assets'
import { art, cards, factions, fresh, loadProfile, prize, saveKey, seasons, type Season } from './cards'
import { newGame, type Game } from './game'
import { Action, Fan, Modal, Mon, Rules, vars } from './ui'
import { Library } from './Library'
import { setMute, sound, unlock } from './sound'
import '@fontsource-variable/noto-serif-jp'
import './style.css'
const Battle = lazy(() => import('./Battle'))
type Page = 'home' | 'select' | 'deck' | 'book' | 'play'
function randomRival(s: Season) {
  return seasons.filter((v) => v !== s)[Math.floor(Math.random() * 3)]
}
function Petals() {
  return (
    <div className="petals" aria-hidden="true">
      {Array.from({ length: 21 }, (_, i) => (
        <i
          key={i}
          style={vars({
            '--x': ((i * 37) % 118) - 16 + 'vw',
            '--z': ((i * 71) % 12) + 7 + 'px',
            '--t': (i % 7) + 11 + 's',
            '--lag': ((-i * 13) % 23) + 's',
          })}
        />
      ))}
    </div>
  )
}
function Home({
  go,
  wins,
  losses,
  owned,
}: {
  go: (s: Page) => void
  wins: number
  losses: number
  owned: number
}) {
  return (
    <main className="home">
      <div className="showcase" aria-hidden="true">
        {[1, 3, 0, 2, 5].map((id, i) => (
          <div
            key={id}
            className={'show-card sc' + i}
            style={vars({ '--i': i - 2, '--a': Math.abs(i - 2) })}
          >
            <div>
              <img src={art(id)} alt="" draggable="false" />
            </div>
          </div>
        ))}
      </div>
      <Petals />
      <div className="home-content">
        <div className="brand">
          <div className="kicker">
            <i />
            花札・四季合戦
            <i />
          </div>
          <h1>
            <img src={assetUrl('/assets/art/logo.webp')} alt="花ノ陣" />
            <span className="seal">
              花<br />札
            </span>
          </h1>
          <div className="subtitle">HANA NO JIN</div>
        </div>
        <nav className="menu">
          <Action red icon={<Fan />} onClick={() => go('select')}>
            対局開始
          </Action>
          <Action icon={<Layers />} onClick={() => go('deck')}>
            デッキ編成
          </Action>
          <Action icon={<BookOpen />} onClick={() => go('book')}>
            札図鑑
          </Action>
        </nav>
        <div className="record">
          <span>
            <Trophy /> {wins} 勝 {losses} 敗
          </span>
          <i />
          <span>
            <GalleryVerticalEnd /> {owned} / {cards.length}
          </span>
        </div>
      </div>
    </main>
  )
}
function Selection({
  s,
  r,
  choose,
  rival,
  start,
  length,
}: {
  s: Season
  r: Season
  choose: (s: Season) => void
  rival: (s: Season) => void
  start: () => void
  length: number
}) {
  return (
    <main className="selection page">
      <h2 className="heading">勢力選択</h2>
      <div className="choices">
        {seasons.map((t) => {
          const f = factions[t]
          return (
            <button
              key={t}
              aria-pressed={s === t}
              className={'choice paper ' + (s === t ? 'selected' : '')}
              style={vars({ '--c': f.color })}
              onClick={() => choose(t)}
            >
              <div className="choice-art">
                <img src={art(f.art)} alt="" />
                <b>{f.name}</b>
              </div>
              <div className="choice-text">
                <span>{f.style}型</span>
                <h3>{f.lead}</h3>
                <p>{f.effect}</p>
              </div>
              {s === t && (
                <em>
                  <Check />
                </em>
              )}
            </button>
          )
        })}
      </div>
      <div className="cpu-select">
        <b>
          対戦相手 <small>CPU</small>
        </b>
        {seasons.map((t) => (
          <button
            key={t}
            aria-label={factions[t].name + 'のCPU'}
            aria-pressed={r === t}
            onClick={() => rival(t)}
            style={vars({ '--c': factions[t].color })}
          >
            {factions[t].name}
          </button>
        ))}
      </div>
      <Action red onClick={start} icon={<Fan />}>
        対局へ
      </Action>
      <small>
        {factions[s].name}のデッキ　{length}枚
      </small>
    </main>
  )
}
function App() {
  const [p, setP] = useState(loadProfile)
  const [page, go] = useState<Page>('home')
  const [r, setR] = useState(() => randomRival(p.season))
  const [panel, open] = useState<'rules' | 'settings' | 'reset' | 'leave' | null>(null)
  const [game, setGame] = useState<Game | null>(null)
  const [rewards, setRewards] = useState<number[]>([])
  const [error, setError] = useState(false)
  const [serial, restart] = useState(0)
  useEffect(() => {
    setMute(p.mute)
    try {
      localStorage.setItem(saveKey, JSON.stringify(p))
    } catch {
      setError(true)
    }
  }, [p])
  useEffect(() => {
    const activate = () => unlock()
    const click = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest('button')) sound('tick')
    }
    window.addEventListener('pointerdown', activate)
    window.addEventListener('keydown', activate)
    window.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('pointerdown', activate)
      window.removeEventListener('keydown', activate)
      window.removeEventListener('click', click, true)
    }
  }, [])
  const start = () => {
    setGame(newGame(p.season, r, p.decks[p.season]))
    setRewards([])
    restart((n) => n + 1)
    go('play')
    sound('drum')
  }
  function update(g: Game) {
    if (g.phase === 'over' && game?.phase !== 'over') {
      const won = g.outcome === 0 ? prize(p.owned, r) : []
      setRewards(won)
      setP((prev) => ({
        ...prev,
        owned: prev.owned.concat(won),
        wins: prev.wins + Number(g.outcome === 0),
        losses: prev.losses + Number(g.outcome === 1),
        draws: prev.draws + Number(g.outcome === 'tie'),
      }))
    }
    setGame(g)
  }
  const home = () => {
    setGame(null)
    go('home')
    open(null)
  }
  const playing = page === 'play'
  const close = () => open(null)
  const toggle = () => {
    setMute(!p.mute)
    unlock()
    sound('turn')
    setP({ ...p, mute: !p.mute })
  }
  return (
    <div className={'app ' + page}>
      {page !== 'home' && !playing && <div className="wash" />}
      <header>
        {page !== 'home' && (
          <button
            className="back pill"
            onClick={() => (playing && game?.phase !== 'over' ? open('leave') : home())}
          >
            <ChevronLeft />
            {playing ? '退出' : '戻る'}
          </button>
        )}
        <div className="tools">
          <button className="pill help" onClick={() => open('rules')} aria-label="遊び方">
            <BookOpenText />
            <span>遊び方</span>
          </button>
          <button
            className="circle"
            title={p.mute ? '音をオン' : 'ミュート'}
            aria-label={p.mute ? '音をオン' : 'ミュート'}
            onClick={toggle}
          >
            {p.mute ? <VolumeX /> : <Volume2 />}
          </button>
          <button className="circle" aria-label="設定" title="設定" onClick={() => open('settings')}>
            <Settings />
          </button>
        </div>
      </header>
      {page === 'home' && <Home go={go} wins={p.wins} losses={p.losses} owned={p.owned.length} />}
      {page === 'select' && (
        <Selection
          s={p.season}
          r={r}
          choose={(season) => setP({ ...p, season })}
          rival={setR}
          start={start}
          length={p.decks[p.season].length}
        />
      )}
      {(page === 'deck' || page === 'book') && <Library book={page === 'book'} p={p} setP={setP} go={go} />}
      {playing && game && (
        <Suspense
          fallback={
            <div className="loading">
              <Mon />
              対局の準備中
            </div>
          }
        >
          <Battle
            key={serial}
            game={game}
            update={update}
            rewards={rewards}
            rematch={start}
            go={go}
            paused={!!panel}
          />
        </Suspense>
      )}
      {panel === 'rules' && <Rules onClose={close} />}
      {panel === 'settings' && (
        <Modal title="設定" onClose={close}>
          <div className="setting">
            <b>効果音</b>
            <button className="pill" onClick={toggle}>
              {p.mute ? (
                <>
                  <VolumeX />
                  オフ
                </>
              ) : (
                <>
                  <Volume2 />
                  オン
                </>
              )}
            </button>
          </div>
          <div className="setting">
            <b>戦績</b>
            <span>
              {p.wins} 勝　{p.losses} 敗　{p.draws} 分
            </span>
          </div>
          <div className="setting">
            <b>札図鑑</b>
            {p.owned.length} / {cards.length} 枚
          </div>
          <p>
            {error
              ? '保存できません。ブラウザの設定をご確認ください。'
              : 'このブラウザに進捗を自動保存しています。'}
          </p>
          {!playing && (
            <button className="text-btn" onClick={() => open('reset')}>
              <RotateCcw />
              進捗をリセット
            </button>
          )}
        </Modal>
      )}
      {panel === 'reset' && (
        <Modal title="進捗をリセット" onClose={close}>
          <p>獲得した札・デッキ・戦績を初期状態に戻します。元には戻せません。</p>
          <Action
            red
            onClick={() => {
              setP(fresh())
              home()
            }}
          >
            リセットする
          </Action>
        </Modal>
      )}
      {panel === 'leave' && (
        <Modal title="対局を退出" onClose={close}>
          <p>この対局を終了してタイトルに戻ります。戦績は変わりません。</p>
          <Action red onClick={home}>
            退出する
          </Action>
        </Modal>
      )}
      {error && <small className="storage-alert">保存が無効です</small>}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
