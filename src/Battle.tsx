import { useEffect, useState } from 'react'
import {
  Check,
  ChevronRight,
  CloudRain,
  GalleryVerticalEnd,
  Layers,
  ScrollText,
  Snowflake,
  Sun,
  Trophy,
} from 'lucide-react'
import { art, cards, factions, rows, skills, type Row } from './cards'
import {
  cpuMove,
  deal,
  isUnit,
  kan,
  koiPoints,
  moves,
  nextRound,
  play,
  score,
  value,
  weatherName,
  who,
  type Game,
  type Move,
  type Piece,
  type Side,
} from './game'
import { Action, CardFace, Details, Modal, Mon, factionName, vars } from './ui'
import { Playfield } from './Playfield'
import { sound } from './sound'
import './battle.css'

type Props = {
  game: Game
  update: (g: Game) => void
  rewards: number[]
  rematch: () => void
  go: (page: 'deck' | 'home') => void
  paused: boolean
}
type Inspect = 'leader' | 'log' | { unit: Piece; hand?: boolean; points?: number }

function Deal({ g, begin }: { g: Game; begin: (ids: number[]) => void }) {
  const [ids, choose] = useState<number[]>([])
  const [over, focus] = useState<number>()
  const hand = g.players[0].hand
  const active = hand.find((c) => c.uid === over)
  return (
    <div className="deal-cover">
      <section className="paper deal-panel">
        <div className="versus">
          <Mon />
          {factionName(g.players[0].s)} <span>対</span> {factionName(g.players[1].s)}
          <Mon />
        </div>
        <h2 className="heading">手札の引き直し</h2>
        <p>交換したい札を2枚まで選べます。局の間に手札の補充はありません。</p>
        <div className="deal-hand">
          {hand.map((c) => (
            <button
              key={c.uid}
              aria-label={cards[c.id].name}
              aria-pressed={ids.includes(c.uid)}
              onMouseEnter={() => focus(c.uid)}
              onMouseLeave={() => focus(undefined)}
              onFocus={() => focus(c.uid)}
              onClick={() => {
                if (ids.includes(c.uid)) choose(ids.filter((x) => x !== c.uid))
                else if (ids.length < 2) choose([...ids, c.uid])
              }}
            >
              <CardFace id={c.id} />
              {ids.includes(c.uid) && (
                <b>
                  <Check />
                  交換
                </b>
              )}
            </button>
          ))}
        </div>
        <div className="deal-tip">
          {active ? skills[cards[active.id].skill] : '引き直し　' + ids.length + ' / 2 枚'}
        </div>
        <Action red onClick={() => begin(ids)}>
          {ids.length ? ids.length + '枚交換して開始' : 'この手札で開始'}
        </Action>
      </section>
    </div>
  )
}

function ScorePanel({ g, side }: { g: Game; side: Side }) {
  const p = g.players[side],
    f = factions[p.s]
  return (
    <div
      className={
        'score-box ' + (side ? 'enemy' : 'self') + (g.turn === side && !p.passed ? ' current' : '')
      }
      style={vars({ '--c': f.color })}
    >
      <div className="portrait">
        <img src={art(f.symbol)} alt="" />
        <b>{f.name}</b>
      </div>
      <div className="points">
        <span>{p.passed ? 'パス' : side ? 'CPU' : 'あなた'}</span>
        <strong>{score(g, side)}</strong>
      </div>
      {p.koi !== 'ready' && p.koi !== 'miss' && (
        <span className={'koi-tag ' + p.koi}>
          {p.koi === 'pending'
            ? 'こいこい中'
            : (p.koi === 'agari' ? 'あがり' : 'こいこい') + ' ＋' + koiPoints(p)}
        </span>
      )}
      <div className="counts">
        <span title="手札">
          <GalleryVerticalEnd />
          {p.hand.length}
        </span>
        <span title="山札">
          <Layers />
          {p.pile.length}
        </span>
      </div>
      <div className="pips" aria-label={p.wins + '勝'}>
        {[1, 2].map((n) => (
          <i key={n} className={p.wins >= n ? 'won' : ''} />
        ))}
      </div>
    </div>
  )
}

function KoiChoice({ g, act }: { g: Game; act: (m: Move) => void }) {
  const units = g.players[0].hand.filter(isUnit)
  return (
    <Modal title="地と天が揃いました" cls="koi-choice">
      <div className="koi-tally">
        あなた <b>{score(g, 0)}</b> 対 <b>{score(g, 1)}</b> CPU
      </div>
      <p>
        {units.length
          ? '手札の戦力札はあと' + units.length + '枚です。'
          : '手札に戦力札がないため、あがりを選べます。'}
      </p>
      <div className="koi-buttons">
        <button aria-label="あがり" onClick={() => act({ kind: 'agari' })}>
          <span>あがり</span>
          <b>＋2</b>
          <small>今すぐ加点</small>
        </button>
        <button aria-label="こいこい" disabled={!units.length} onClick={() => act({ kind: 'koikoi' })}>
          <span>こいこい</span>
          <b>＋5</b>
          <small>
            次の自分の番に
            <br />
            戦力札を1枚出す
          </small>
        </button>
      </div>
      <small>こいこいの次にパス・特殊札・天候札・大将札を選ぶと加点はありません。</small>
    </Modal>
  )
}

function Conditions({ g, log }: { g: Game; log: () => void }) {
  return (
    <>
      <div className="forecast">
        <h3>天 候</h3>
        {!g.weather.地 && !g.weather.天 && (
          <div>
            <Sun />
            快晴
          </div>
        )}
        {g.weather.地 && (
          <div>
            <Snowflake />
            大雪
          </div>
        )}
        {g.weather.天 && (
          <div>
            <CloudRain />
            五月雨
          </div>
        )}
      </div>
      <button className="recent" onClick={log}>
        <b>
          <ScrollText />
          対局ログ
          <ChevronRight />
        </b>
        <div>
          {g.log.slice(-3).map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </button>
    </>
  )
}
function Reveal({ rewards }: { rewards: number[] }) {
  useEffect(() => {
    const timers = rewards.map((_, i) => setTimeout(() => sound('flip'), 800 + i * 500))
    return () => timers.forEach(clearTimeout)
  }, [rewards])
  return (
    <div className="rewards">
      {rewards.map((id, i) => (
        <div key={id} className="reveal" style={{ animationDelay: 0.38 + i * 0.5 + 's' }}>
          <div className="reverse">
            <Mon />
          </div>
          <CardFace id={id} />
        </div>
      ))}
    </div>
  )
}
function End({ game: g, rewards, rematch, go, update }: Props) {
  const over = g.phase === 'over',
    result = over ? g.outcome : g.roundWinner
  const [a, b] = g.players
  useEffect(() => {
    sound(result === 0 ? 'win' : 'drum')
  }, [result])
  return (
    <Modal
      title={
        (over ? '' : '第' + kan[g.round] + '局　') +
        (result === 'tie' ? '引き分け' : result === 0 ? '勝利' : '敗北')
      }
      cls="result"
    >
      <div className="score-end">
        <span>
          {factionName(a.s)}
          <b>あなた</b>
        </span>
        <strong>
          {a.wins} － {b.wins}
        </strong>
        <span>
          {factionName(b.s)}
          <b>CPU</b>
        </span>
      </div>
      <p>
        第{kan[g.round]}局　戦力 {score(g, 0)} 対 {score(g, 1)}
        {g.roundWinner === 'tie' && '　両者に1勝'}
      </p>
      {over ? (
        <>
          {result === 0 &&
            (rewards.length ? (
              <>
                <h3>
                  <Trophy /> 新しい札を獲得
                </h3>
                <Reveal rewards={rewards} />
              </>
            ) : (
              <p>全種類の札を所持しています。</p>
            ))}
          <Action red onClick={rematch}>
            再戦する
          </Action>
          <div className="result-links">
            <button className="text-btn" onClick={() => go('deck')}>
              デッキ編成
            </button>
            <button className="text-btn" onClick={() => go('home')}>
              タイトルへ
            </button>
          </div>
        </>
      ) : (
        <>
          <p>
            残りの手札　あなた {a.hand.length} 枚 ／ 相手 {b.hand.length} 枚
          </p>
          <Action red onClick={() => update(nextRound(g))}>
            次の局へ
          </Action>
        </>
      )}
    </Modal>
  )
}
export default function Battle(props: Props) {
  const { game: g, update, paused } = props
  const [view, inspect] = useState<Inspect | null>(null)
  const [over, focus] = useState<number | null>(null)
  const [p] = g.players
  const leader = factions[p.s]
  const mine = g.turn === 0 && g.phase === 'play' && !p.passed && g.afterChoice === undefined
  const pending = mine && p.koi === 'pending'
  const active = p.hand.find((u) => u.uid === over)
  const act = (m: Move) => {
    inspect(null)
    focus(null)
    update(play(g, m))
  }
  const close = () => inspect(null)
  useEffect(() => {
    if (g.phase !== 'play' || paused || g.turn !== 1 || g.peek.length || view) return
    const timer = setTimeout(() => update(play(g, cpuMove(g))), g.players[0].passed ? 1340 : 1160)
    return () => clearTimeout(timer)
  }, [g, paused, view, update])
  useEffect(() => {
    if (g.phase === 'deal') return
    const m = g.last
    if (!m) {
      sound('drum')
      return
    }
    if (m.move.kind === 'pass') {
      sound('pass')
      return
    }
    if (m.move.kind === 'koikoi' || m.move.kind === 'agari') {
      sound(m.move.kind === 'koikoi' ? 'koi' : 'turn')
      return
    }
    if (m.move.kind === 'leader') sound('drum')
    const timer = setTimeout(() => sound('card'), m.id !== undefined && cards[m.id].row ? 305 : 100)
    return () => clearTimeout(timer)
  }, [g.sequence, g.round, g.phase])
  if (g.phase === 'deal') return <Deal g={g} begin={(ids) => update(deal(g, ids))} />
  const last = g.last
  const selected = typeof view === 'object' && view ? view : null
  const options = moves(g).filter((m) => m.kind === 'card' && m.uid === selected?.unit.uid)
  const card = selected && cards[selected.unit.id]
  const rowActions = (chief: boolean) => (
    <div className="row-actions">
      {rows.map((row: Row) => (
        <button
          key={row}
          className="pill"
          onClick={() => act(chief ? { kind: 'leader', row } : options.find((m) => m.row === row)!)}
        >
          {chief && p.s === 'winter' ? weatherName(row) : row + 'の列'}
        </button>
      ))}
    </div>
  )
  return (
    <main className="battle">
      <div className="turn">
        <span>第{kan[g.round]}局</span>
        <Mon />
        <b>
          {g.afterChoice !== undefined
            ? g.turn === 0
              ? '選択中'
              : '相手が選択中'
            : pending
              ? '戦力札で＋5'
              : mine
                ? 'あなたの番'
                : p.passed
                  ? 'パス中'
                  : '相手の番'}
        </b>
      </div>
      <Playfield g={g} onView={(u) => inspect({ unit: u, points: u.points })}>
        <ScorePanel g={g} side={1} />
        <ScorePanel g={g} side={0} />
        <Conditions g={g} log={() => inspect('log')} />
      </Playfield>
      <div className="dock">
        <button
          className="chief"
          aria-label={'大将札 ' + leader.lead}
          onClick={() => inspect('leader')}
          disabled={p.used}
        >
          <img src={art(leader.art)} alt="" />
          <div>
            <span>{p.used ? '使用済み' : '大将札'}</span>
            <b>{leader.lead}</b>
          </div>
        </button>
        <div
          className={'hand ' + (p.hand.length <= 4 ? 'few' : '')}
          style={vars({
            '--n': Math.max(p.hand.length, 1),
            '--cols': Math.max(4, Math.ceil(p.hand.length / 2)),
          })}
        >
          {p.hand.map((unit, i) => (
            <button
              key={unit.uid}
              className={pending && isUnit(unit) ? 'koi-unit' : ''}
              aria-label={'手札 ' + cards[unit.id].name}
              style={vars({ '--offset': i - (p.hand.length - 1) / 2 })}
              onMouseEnter={() => focus(unit.uid)}
              onMouseLeave={() => focus(null)}
              onFocus={() => focus(unit.uid)}
              onBlur={() => focus(null)}
              onClick={() => {
                focus(null)
                inspect({ unit, hand: true })
              }}
            >
              <CardFace id={unit.id} />
            </button>
          ))}
          {p.hand.length === 0 && <p>手札はありません</p>}
        </div>
        <Action className="pass" disabled={!mine} onClick={() => act({ kind: 'pass' })} red>
          {p.passed ? 'パス中' : pending ? 'パス（＋0）' : 'パス'}
        </Action>
      </div>
      {active && <div className="hover-tip">{skills[cards[active.id].skill]}</div>}
      {last && (
        <div
          className={'announce ' + (last.move.kind === 'koikoi' ? 'koi-call' : '')}
          key={g.sequence}
          role="status"
        >
          {who[last.side]}　{last.label}
        </div>
      )}
      {g.afterChoice !== undefined && g.turn === 0 && <KoiChoice g={g} act={act} />}
      {view === 'log' && (
        <Modal title="対局ログ" onClose={close}>
          <div className="log scroll">
            {g.log
              .slice()
              .reverse()
              .map((msg, i) => (
                <div key={i}>{msg}</div>
              ))}
          </div>
        </Modal>
      )}
      {view === 'leader' && (
        <Modal title="大将札" onClose={close}>
          <h3>{leader.lead}</h3>
          {pending && <p className="warn">大将札を使うと、こいこいの加点はありません。</p>}
          <p>
            {leader.effect} <br />
            試合中、一度だけ使用できます。
          </p>
          {mine ? (
            p.s === 'winter' || p.s === 'summer' ? (
              rowActions(true)
            ) : (
              <Action red onClick={() => act({ kind: 'leader' })}>
                発動する
              </Action>
            )
          ) : (
            <small>自分の番に使えます。</small>
          )}
        </Modal>
      )}
      {selected && card && (
        <Modal title={selected.hand ? '手札' : '場の札'} onClose={close}>
          {pending && selected.hand && (
            <p className="warn">
              {isUnit(selected.unit)
                ? 'この札でこいこい成功 ＋5'
                : 'この札を使うと、こいこいの加点はありません。'}
            </p>
          )}
          <Details
            id={card.id}
            points={selected.points}
            action={
              selected.hand &&
              mine &&
              card.skill !== '替' &&
              (card.skill === '酒' ? (
                rowActions(false)
              ) : (
                <Action red onClick={() => act(options[0])}>
                  札を出す
                </Action>
              ))
            }
          />
          {selected.hand && mine && card.skill === '替' && (
            <>
              <p>{options.length ? '手札に戻す札を選択' : '回収できる札がありません。'}</p>
              <div className="targets">
                {options.map((m) => {
                  const u = p[m.row!].units.find((v) => v.uid === m.target)!
                  return (
                    <button className="pill" key={u.uid} onClick={() => act(m)}>
                      {cards[u.id].name}　{value(g, 0, m.row!, u)}
                    </button>
                  )
                })}
              </div>
            </>
          )}
          {selected.hand && !mine && <p>自分の番に使えます。</p>}
        </Modal>
      )}
      {g.peek.length > 0 && (
        <Modal title="月見の宴">
          <p>相手の手札を覗き見しました。</p>
          <div className="rewards">
            {g.peek.map((u) => (
              <CardFace key={u.uid} id={u.id} />
            ))}
          </div>
          <Action red onClick={() => update({ ...g, peek: [] })}>
            対局に戻る
          </Action>
        </Modal>
      )}
      {(g.phase === 'between' || g.phase === 'over') && <End {...props} />}
    </main>
  )
}
