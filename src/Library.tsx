import { useState, type Dispatch, type SetStateAction } from 'react'
import { Check, Minus, Plus, ScanSearch, Sparkles, RotateCcw, LockKeyhole } from 'lucide-react'
import {
  art,
  cards,
  count,
  deckError,
  deckStats,
  factions,
  isGuardian,
  recommend,
  seasons,
  skills,
  type Group,
  type Profile,
  type Season,
} from './cards'
import { Action, CardFace, Details, Modal, vars } from './ui'
import './library.css'

type Props = {
  book: boolean
  p: Profile
  setP: Dispatch<SetStateAction<Profile>>
  go: (s: 'select' | 'book' | 'deck') => void
}
export function Library({ book, p, setP, go }: Props) {
  const s = p.season
  const [filter, choose] = useState<Group | 'all'>('all')
  const [preview, show] = useState<number | null>(null)
  const [draft, setDraft] = useState(p.decks[s])
  const [message, notify] = useState('')
  const [original, reset] = useState(p.decks[s])
  const deck = draft,
    { light, special, power } = deckStats(deck)
  const problem = deckError(deck, s, p.owned)
  const valid = (d: number[]) => deckError(d, s, p.owned, true)
  const edit = (d: number[], msg = '') => {
    const e = valid(d)
    notify(e || msg)
    if (e) return
    setDraft(d)
    if (!deckError(d, s, p.owned)) setP({ ...p, decks: { ...p.decks, [s]: d } })
  }
  const remove = (id: number) => edit(deck.filter((_, i) => i !== deck.indexOf(id)))
  const change = (season: Season) => {
    setDraft(p.decks[season])
    reset(p.decks[season])
    notify('')
    setP({ ...p, season })
  }
  const group = (g: Group) => (g === 'neutral' ? '中立' : factions[g].name)
  const list = cards
    .filter((c) =>
      book
        ? filter === 'all' || c.group === filter
        : p.owned.includes(c.id) && (c.group === s || c.group === 'neutral')
    )
    .sort(
      (a, b) =>
        Number(p.owned.includes(b.id)) - Number(p.owned.includes(a.id)) ||
        Number(a.group === 'neutral') - Number(b.group === 'neutral') ||
        Number(b.skill === '風') - Number(a.skill === '風') ||
        Number(b.rare) - Number(a.rare) ||
        a.id - b.id
    )
  return (
    <main className={'library page ' + (book ? 'album' : '')}>
      <h2 className="heading">{book ? '札図鑑' : 'デッキ編成'}</h2>
      <nav className="tabs">
        {book && (
          <button aria-pressed={filter === 'all'} onClick={() => choose('all')}>
            全て
          </button>
        )}
        {seasons.map((t) => (
          <button
            key={t}
            style={vars({ '--c': factions[t].color })}
            onClick={() => (book ? choose(t) : change(t))}
            aria-pressed={book ? filter === t : s === t}
          >
            {group(t)}
          </button>
        ))}
        {book && (
          <button aria-pressed={filter === 'neutral'} onClick={() => choose('neutral')}>
            中立
          </button>
        )}
      </nav>
      <div className="collection-layout">
        <section className="paper storage">
          <div className="section-top">
            {book ? (
              <>
                <b>
                  所持率　{Math.floor((100 * p.owned.length) / cards.length)} %　
                  <small>
                    {p.owned.length} / {cards.length}
                  </small>
                </b>
                <button className="text-btn" onClick={() => go('deck')}>
                  デッキ編成へ ›
                </button>
              </>
            ) : (
              <>
                <b>所持カード</b>
                <small>
                  札を選んで追加　
                  <ScanSearch /> で詳細
                </small>
              </>
            )}
          </div>
          <div className="gallery" key={book ? filter : s}>
            {list.map((c) => {
              const id = c.id,
                locked = !p.owned.includes(id),
                copies = count(deck, id)
              return (
                <div key={id} className="entry">
                  <button
                    className="tile"
                    title={locked ? '未所持' : c.name + ' ・ ' + skills[c.skill]}
                    aria-label={locked ? '未所持' : c.name + (book ? 'の詳細' : 'を追加')}
                    onClick={() => (book ? show(id) : edit([...deck, id]))}
                  >
                    <CardFace id={id} hidden={locked} />
                    {!book && (
                      <span className={'copies ' + (copies === c.limit ? 'full' : '')}>
                        {copies} / {c.limit}
                      </span>
                    )}
                    {book && (
                      <span className="copies">
                        {locked ? (
                          <LockKeyhole />
                        ) : isGuardian(id) ? (
                          '四神'
                        ) : c.rare ? (
                          '希少'
                        ) : (
                          group(c.group)
                        )}
                      </span>
                    )}
                  </button>
                  {!book && (
                    <button className="zoom" aria-label={c.name + 'の詳細'} onClick={() => show(id)}>
                      <ScanSearch />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
        {!book && (
          <section className="paper editing">
            <div className="section-top">
              <b>
                {group(s)}のデッキ　{deck.length} 枚
              </b>
              <small>戦力 {power}</small>
            </div>
            <div className="constraints">
              <span className={problem ? 'warn' : ''}>計 18〜22枚</span>
              <span>特殊・天候 {special}/6</span>
              <span>光 {light}/4</span>
            </div>
            <div className="deck-list">
              {Array.from(new Set(deck)).map((id) => {
                const c = cards[id]
                return (
                  <div key={id} className="deck-row">
                    <button onClick={() => show(id)}>
                      <img src={art(id)} alt="" />
                      <span>
                        {c.row ?? '術'} {c.power || '－'}
                      </span>
                      {c.name}
                    </button>
                    <button aria-label={c.name + 'を外す'} onClick={() => remove(id)}>
                      <Minus />
                    </button>
                    <b>{count(deck, id)}</b>
                    <button
                      aria-label={c.name + 'を増やす'}
                      disabled={!!valid([...deck, id])}
                      onClick={() => edit([...deck, id])}
                    >
                      <Plus />
                    </button>
                  </div>
                )
              })}
            </div>
            <small role="status" className={'status ' + (problem || message ? 'warn' : '')}>
              {message ||
                (problem ? (
                  problem + '（未保存）'
                ) : (
                  <>
                    <Check />
                    自動保存済み
                  </>
                ))}
            </small>
            <div className="deck-buttons">
              <button
                className="text-btn"
                onClick={() => edit(recommend(s, p.owned), 'おすすめの18枚を保存しました')}
              >
                <Sparkles />
                おすすめ自動編成
              </button>
              <button
                className="text-btn"
                title="編集前に戻す"
                aria-label="編集前に戻す"
                onClick={() => edit(original, '編集前に戻しました')}
              >
                <RotateCcw />
              </button>
            </div>
            <Action red disabled={!!problem} onClick={() => go('select')}>
              対局へ
            </Action>
          </section>
        )}
      </div>
      {preview !== null && (
        <Modal title="札の詳細" onClose={() => show(null)}>
          {p.owned.includes(preview) ? (
            <Details
              id={preview}
              action={
                book ? (
                  <small>編成上限　{cards[preview].limit}枚</small>
                ) : (
                  <Action
                    disabled={!!valid([...deck, preview])}
                    red
                    onClick={() => {
                      edit([...deck, preview])
                      show(null)
                    }}
                  >
                    追加する
                  </Action>
                )
              }
            />
          ) : isGuardian(preview) ? (
            <>
              <LockKeyhole />
              <h3>四神札・{cards[preview].name}</h3>
              <p>
                「四季巡り」で{group(cards[preview].group)}
                の陣を使い、春夏秋冬すべての相手に勝つと手に入ります。
              </p>
            </>
          ) : (
            <>
              <LockKeyhole />
              <h3>未所持の希少札</h3>
              <p>
                {cards[preview].group === 'neutral'
                  ? 'どの季節の相手からも獲得できます。'
                  : group(cards[preview].group) + 'の陣に勝つと獲得しやすくなります。'}
              </p>
            </>
          )}
        </Modal>
      )}
    </main>
  )
}
