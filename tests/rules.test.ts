import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { cards, seasons, fresh, prize, recommend, starters, deckError, type Season } from '../src/cards.ts'
import {
  newGame,
  deal,
  play,
  cpuMove,
  nextRound,
  moves,
  score,
  subtotal,
  type Game,
  type Move,
} from '../src/game.ts'

function table(season: Season = 'spring') {
  return deal(newGame(season, 'summer', starters[season]), [])
}
function units(...ids: number[]) {
  return ids.map((id, uid) => ({ id, uid }))
}
const pass: Move = { kind: 'pass' }
const leader: Move = { kind: 'leader' }
function use(g: Game, id: number, extra: Partial<Move> = {}) {
  const c = g.players[g.turn].hand.find((c) => c.id === id)!
  return play(g, { kind: 'card', uid: c.uid, ...extra })
}
test('18-card starters, legal recommendations even with every rare card, limits', () => {
  const owned = cards.map((c) => c.id)
  for (const s of seasons) {
    assert.equal(starters[s].length, 18)
    assert.equal(deckError(starters[s], s, fresh().owned), '')
    assert.equal(deckError(recommend(s, owned), s, owned), '')
  }
  assert.match(deckError(starters.spring.slice(1), 'spring', owned), /18/)
  assert.match(deckError([...starters.spring, 22, 24, 23], 'spring', owned), /6/)
  assert.match(deckError([...starters.winter, 4, 29], 'winter', owned), /4/)
  assert.ok(deckError([...starters.spring, 30], 'spring', fresh().owned))
  assert.ok(deckError([...starters.spring, 32], 'spring', owned))
  assert.ok(deckError([...starters.spring, 0], 'spring', owned))
})
test('one initial mulligan for at most 2 physical cards, no round refill', () => {
  const first = newGame('summer', 'spring', starters.summer)
  const initial = first.players[0].hand
  let g = deal(
    first,
    initial.map((c) => c.uid)
  )
  assert.equal(g.players[0].hand.length, 8)
  assert.equal(g.players[0].hand.filter((c) => initial.some((x) => x.uid === c.uid)).length, 6)
  assert.equal(deal(g, [0]), g)
  g.players[0].hand = units(1, 2, 3)
  g = play(use(g, 1), pass)
  g = nextRound(play(g, pass))
  assert.equal(g.players[0].hand.length, 2)
  assert.equal(score(g, 0), 0)
  assert.equal(g.round, 2)
})
test('draw gives both a win, at most three rounds, simultaneous second win is a draw', () => {
  const t = play(play(table(), pass), pass)
  assert.deepEqual(
    t.players.map((p) => p.wins),
    [1, 1]
  )
  assert.equal(play(play(nextRound(t), pass), pass).outcome, 'tie')
  let g = table()
  for (let i = 0; i < 3; i++) {
    g.players[i % 2].地.units = units(1)
    g = play(play(g, pass), pass)
    if (i < 2) g = nextRound(g)
  }
  assert.equal(g.phase, 'over')
  assert.equal(g.outcome, 0)
})
test('bond, sake, summer leader, both weathers, light immunity and clear', () => {
  let g = table('summer')
  const p = g.players[0]
  p.地.units = units(8, 8, 8, 1)
  p.天.units = units(7, 0)
  p.hand = units(25, 22, 23, 24)
  g.players[1].地.units = units(3)
  g.players[1].天.units = units(7)
  g.players[1].passed = true
  assert.equal(subtotal(g, 0, '地'), 32)
  g = use(g, 25, { row: '地' })
  g = play(g, { ...leader, row: '地' })
  assert.equal(subtotal(g, 0, '地'), 68)
  assert.equal(
    moves(g).some((m) => m.kind === 'leader'),
    false
  )
  g = use(use(g, 22), 23)
  assert.equal(score(g, 0), 20)
  assert.equal(score(g, 1), 2)
  g = use(g, 24)
  assert.equal(score(g, 0), 82)
  assert.equal(score(g, 1), 12)
  g = nextRound(play(g, pass))
  assert.equal(g.players[0].used, true)
  assert.equal(g.players[0].地.boost, 0)
  assert.equal(g.players[0].地.doubled, false)
})
test('spy draws two, swaps cannot select spy or light', () => {
  let g = table()
  g.players[0].hand = units(27, 7)
  g.players[1].hand = units(26)
  g.players[1].地.units = units(1, 3).map((c) => ({ ...c, uid: 20 + c.uid }))
  g = use(g, 27)
  assert.equal(g.players[0].hand.length, 3)
  assert.equal(g.players[0].pile.length, 8)
  assert.equal(score(g, 1), 18)
  assert.deepEqual(
    moves(g)
      .filter((m) => m.kind === 'card')
      .map((m) => m.target),
    [21]
  )
  g = use(g, 26, { row: '地', target: 21 })
  assert.equal(score(g, 1), 12)
  assert.equal(g.players[1].hand[0].id, 3)
})
test('spring buffs only ground, autumn reveals two and draws, winter selects a row', () => {
  let g = table()
  g.players[0].地.units = units(3)
  g.players[0].天.units = units(7)
  assert.equal(score(play(g, leader), 0), 14)
  g = play(table('autumn'), leader)
  assert.equal(g.peek.length, 2)
  assert.ok(g.peek.every((c) => g.players[1].hand.some((x) => x.uid === c.uid)))
  assert.equal(g.players[0].hand.length, 9)
  assert.deepEqual(play(table('winter'), { ...leader, row: '天' }).weather, { 地: false, 天: true })
})
test('CPU plays a spy early, passes with a lead, concedes large gaps, finds weather swing', () => {
  const g = table()
  g.turn = 1
  const [q, p] = g.players
  p.hand = units(0, 27, 7)
  assert.equal(cpuMove(g).uid, 1)
  q.passed = true
  p.地.units = units(3)
  assert.deepEqual(cpuMove(g), pass)
  q.passed = false
  q.hand = units(7, 1)
  q.地.units = units(8, 8, 8, 3)
  p.hand = units(7, 0)
  assert.deepEqual(cpuMove(g), pass)
  p.hand = units(7, 22)
  p.地.units = []
  assert.equal(cpuMove(g).uid, 1)
})
test('rewards never duplicate, prefer opponent faction, stop when complete', () => {
  const owned = fresh().owned
  while (owned.length < cards.length) {
    const next = prize(owned, 'spring')
    assert.ok(next.length >= 1 && next.length <= 2)
    if (!owned.includes(30) || !owned.includes(31)) assert.equal(cards[next[0]].group, 'spring')
    owned.push(...next)
    assert.equal(new Set(owned).size, owned.length)
  }
  assert.deepEqual(prize(owned, 'summer'), [])
})
test('all 16 matchups terminate and keep unique pieces', () => {
  for (const s of seasons)
    for (const t of seasons)
      for (let n = 0; n < 5; n++) {
        let g = deal(newGame(s, t, starters[s]), [])
        for (let steps = 0; g.phase !== 'over'; steps++) {
          assert.ok(steps < 80)
          assert.ok(g.round <= 3)
          if (g.phase === 'between') g = nextRound(g)
          if (g.peek.length) g.peek = []
          const a = moves(g)
          const m = g.turn === 1 ? cpuMove(g) : a[Math.floor(Math.random() * a.length)]
          assert.ok(m)
          const after = play(g, m)
          assert.notEqual(after, g)
          g = after
          const items = g.players.flatMap((p) =>
            [...p.天.units, ...p.地.units, ...p.pile, ...p.hand].map((u) => u.uid)
          )
          assert.equal(new Set(items).size, items.length)
        }
      }
})
