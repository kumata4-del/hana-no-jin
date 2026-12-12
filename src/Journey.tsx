import { useState } from 'react'
import { Award, Check, LockKeyhole } from 'lucide-react'
import { art, cards, factions, guardians, seasons, type Profile, type Season } from './cards'
import { stampCount, titles } from './progress'
import { Details, Modal, factionName, vars } from './ui'
import './journey.css'

type Props = {
  p: Profile
  challenge: (s: Season, rival: Season) => void
  equip: (title: string) => void
}

export function Journey({ p, challenge, equip }: Props) {
  const [showTitles, toggle] = useState(false)
  const [preview, inspect] = useState<Season | null>(null)
  const collection = titles(p)
  const total = stampCount(p)
  return (
    <main className="journey page">
      <h2 className="heading">四季巡り</h2>
      <nav className="tabs">
        <button aria-pressed={!showTitles} onClick={() => toggle(false)}>
          勝印帳　{total} / 16
        </button>
        <button aria-pressed={showTitles} onClick={() => toggle(true)}>
          称号　{collection.filter((t) => t.earned).length} / {collection.length}
        </button>
      </nav>
      {showTitles ? (
        <>
          <p>獲得した称号を選ぶと、タイトル画面に飾れます。</p>
          <div className="title-list">
            {collection.map(({ name, goal, earned }) => (
              <button
                key={name}
                className="paper"
                disabled={!earned}
                aria-pressed={p.title === name}
                onClick={() => equip(p.title === name ? '' : name)}
              >
                {earned ? <Award /> : <LockKeyhole />}
                <span>
                  <b>{name}</b>
                  <small>{goal}</small>
                </span>
                {p.title === name && <Check />}
              </button>
            ))}
          </div>
          <button className="text-btn" disabled={!p.title} onClick={() => equip('')}>
            称号を外す
          </button>
        </>
      ) : (
        <>
          <p>
            {total === 16
              ? '十六の勝印を集め、四神すべてが揃いました。'
              : '同じ陣で春夏秋冬の相手に勝ち、四神札を手に入れましょう。'}
          </p>
          <div className="routes">
            {seasons.map((s) => {
              const id = guardians[s]
              const earned = p.owned.includes(id)
              return (
                <article className="route paper" key={s} style={vars({ '--c': factions[s].color })}>
                  <button
                    className="guardian"
                    aria-label={cards[id].name + 'の詳細'}
                    onClick={() => inspect(s)}
                  >
                    <img src={art(id)} alt="" />
                    <span>{factionName(s)}</span>
                    <strong>{cards[id].name}</strong>
                    {earned ? <b>制覇</b> : <LockKeyhole />}
                  </button>
                  <div className="stamp-row">
                    {seasons.map((t) => {
                      const won = p.stamps[s].includes(t)
                      const label =
                        factionName(s) + 'で' + factions[t].name + 'に挑む' + (won ? '（勝利済み）' : '')
                      return (
                        <button
                          key={t}
                          title={label}
                          aria-label={label}
                          className={won ? 'stamped' : ''}
                          onClick={() => challenge(s, t)}
                        >
                          {factions[t].name}
                        </button>
                      )
                    })}
                  </div>
                </article>
              )
            })}
          </div>
          <small className="stamp-hint">
            札の下の季節を選んで対局へ。<b>朱印</b>は勝利済みです。
          </small>
        </>
      )}
      <div className="journey-record">
        <span>
          連勝 <b>{p.streak}</b>
        </span>
        <span>
          最高連勝 <b>{p.bestStreak}</b>
        </span>
        <span>
          一局の最高戦力 <b>{p.bestScore}</b>
        </span>
      </div>
      {preview && (
        <Modal title="四神札" onClose={() => inspect(null)}>
          <Details
            id={guardians[preview]}
            action={
              <small>
                {p.owned.includes(guardians[preview])
                  ? '獲得済み　編成上限 1枚'
                  : factionName(preview) + 'で勝印を集める　' + p.stamps[preview].length + ' / 4'}
              </small>
            }
          />
        </Modal>
      )}
    </main>
  )
}
