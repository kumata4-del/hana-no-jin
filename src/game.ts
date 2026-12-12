import { cards, rows, factions, starters, shuffle, type Row, type Season, type Skill } from './cards.ts'

export type Side = 0 | 1
export type Piece = { id: number; uid: number }
type Koi = 'ready' | 'pending' | 'agari' | 'success' | 'miss'
export const koiPoints = (p: Player) => (p.koi === 'agari' ? 2 : p.koi === 'success' ? 5 : 0)
export const isUnit = (piece: Piece) => !!cards[piece.id].row
const lane = () => ({ units: [] as Piece[], boost: 0, doubled: false })
function player(s: Season, deck: number[], side: Side) {
  const pile = shuffle(deck).map((id, i) => ({ id, uid: side * 100 + i }))
  return {
    s,
    hand: pile.splice(0, 8),
    pile,
    地: lane(),
    天: lane(),
    wins: 0,
    used: false,
    passed: false,
    koi: 'ready' as Koi,
  }
}
export type Player = ReturnType<typeof player>
export type Move = {
  kind: 'pass' | 'leader' | 'card' | 'agari' | 'koikoi'
  uid?: number
  row?: Row
  target?: number
}
export type Game = {
  players: [Player, Player]
  round: number
  turn: Side
  // Choosing a bonus is free. Resume the normal turn order after the decision.
  afterChoice?: Side
  weather: Record<Row, boolean>
  phase: 'deal' | 'play' | 'between' | 'over'
  outcome: Side | 'tie' | null
  roundWinner: Side | 'tie' | null
  log: string[]
  peek: Piece[]
  last?: { move: Move; side: Side; id?: number; label: string }
  sequence: number
}
export const who = ['あなた', '相手']
export const kan = ['', '一', '二', '三']
export const rival = (side: Side): Side => (side === 0 ? 1 : 0)
export const weatherName = (row: Row) => (row === '地' ? '大雪' : '五月雨')
export function newGame(s: Season, cpu: Season, deck: number[]): Game {
  const opp = starters[cpu].slice()
  opp[opp.indexOf(38)] =
    30 + (['spring', 'summer', 'autumn', 'winter'].indexOf(cpu) * 2 + Math.floor(Math.random() * 2))
  return {
    players: [player(s, deck, 0), player(cpu, opp, 1)],
    turn: 0,
    round: 1,
    phase: 'deal',
    outcome: null,
    roundWinner: null,
    weather: { 天: false, 地: false },
    log: [],
    peek: [],
    sequence: 0,
  }
}
function exchange(p: Player, uids: number[]) {
  const outgoing = p.hand.filter((c) => uids.includes(c.uid)).slice(0, 2)
  if (!outgoing.length) return
  for (const old of outgoing) p.hand[p.hand.indexOf(old)] = p.pile.shift()!
  p.pile = shuffle(p.pile.concat(outgoing))
}
export function deal(game: Game, uids: number[]) {
  if (game.phase !== 'deal') return game
  const g = structuredClone(game)
  exchange(g.players[0], uids)
  const cpu = g.players[1]
  exchange(
    cpu,
    cpu.hand
      .filter(({ id }) => !cards[id].row)
      .slice(1, 3)
      .map((c) => c.uid)
  )
  g.phase = 'play'
  g.log.push('第一局　あなたが先手')
  return g
}
export function value(g: Game, side: Side, row: Row, c: Piece) {
  const card = cards[c.id],
    line = g.players[side][row]
  if (card.skill === '光') return card.power
  if (g.weather[row]) return 1
  const bond = card.skill === '役' && line.units.some((other) => other.id === c.id && other.uid !== c.uid)
  return (card.power * (bond ? 2 : 1) + line.boost) * (line.doubled ? 2 : 1)
}
export function subtotal(g: Game, side: Side, row: Row) {
  return g.players[side][row].units.reduce((n, u) => n + value(g, side, row, u), 0)
}
export const score = (g: Game, side: Side) =>
  subtotal(g, side, '地') + subtotal(g, side, '天') + koiPoints(g.players[side])
export const recoverable = (c: Piece) => !['光', '客'].includes(cards[c.id].skill)
export function moves(g: Game) {
  const p = g.players[g.turn],
    list: Move[] = []
  if (g.phase !== 'play' || p.passed || g.peek.length) return list
  if (g.afterChoice !== undefined) {
    list.push({ kind: 'agari' })
    if (p.hand.some(isUnit)) list.push({ kind: 'koikoi' })
    return list
  }
  for (const c of p.hand) {
    const base: Move = { kind: 'card', uid: c.uid }
    const skill = cards[c.id].skill
    if (skill === '替') {
      for (const row of rows)
        for (const unit of p[row].units.filter(recoverable)) list.push({ ...base, row, target: unit.uid })
    } else if (skill === '酒') {
      for (const row of rows) list.push({ ...base, row })
    } else list.push(base)
  }
  if (!p.used) {
    if (p.s === 'summer' || p.s === 'winter') for (const row of rows) list.push({ kind: 'leader', row })
    else list.push({ kind: 'leader' })
  }
  list.push({ kind: 'pass' })
  return list
}
function finishRound(g: Game) {
  const a = score(g, 0),
    b = score(g, 1)
  const [p, q] = g.players
  if (a >= b) p.wins++
  if (b >= a) q.wins++
  g.roundWinner = a === b ? 'tie' : a > b ? 0 : 1
  g.log.push(
    '第' +
      kan[g.round] +
      '局　' +
      a +
      ' 対 ' +
      b +
      '　' +
      (a === b ? '引き分け' : who[g.roundWinner as Side] + 'の勝ち')
  )
  if (p.wins >= 2 || q.wins >= 2) {
    g.outcome = p.wins === q.wins ? 'tie' : p.wins > q.wins ? 0 : 1
    g.phase = 'over'
  } else g.phase = 'between'
}
export function nextRound(game: Game) {
  if (game.phase !== 'between') return game
  const g = structuredClone(game)
  g.turn = g.roundWinner === 'tie' ? rival(g.turn) : g.roundWinner!
  g.phase = 'play'
  g.round++
  for (const p of g.players) {
    p.地 = lane()
    p.天 = lane()
    p.passed = false
    p.koi = 'ready'
  }
  g.weather = { 地: false, 天: false }
  delete g.last
  g.roundWinner = null
  g.log.push('第' + kan[g.round] + '局　' + who[g.turn] + 'が先手')
  return g
}
function draw(p: Player, n: number) {
  p.hand.push(...p.pile.splice(0, n))
}
function apply(game: Game, m: Move, simulate = false) {
  const g = structuredClone(game),
    s = g.turn,
    t = rival(s),
    p = g.players[s],
    q = g.players[t]
  let label = '',
    id: number | undefined
  const r = m.row!
  const choosing = m.kind === 'agari' || m.kind === 'koikoi'
  if (choosing) {
    p.koi = m.kind === 'agari' ? 'agari' : 'pending'
    label = m.kind === 'agari' ? 'あがり ＋2' : 'こいこい！'
    g.turn = g.afterChoice!
    delete g.afterChoice
  } else if (m.kind === 'pass') {
    p.passed = true
    label = 'パス'
  } else if (m.kind === 'leader') {
    p.used = true
    label = '大将・' + factions[p.s].lead
    switch (p.s) {
      case 'spring':
        p.地.boost += 2
        break
      case 'summer':
        p[r].doubled = true
        label += '（' + r + '）'
        break
      case 'autumn':
        if (!simulate && s === 0) g.peek = shuffle(q.hand).slice(0, 2)
        draw(p, 1)
        break
      case 'winter':
        g.weather[r] = true
        label += '（' + weatherName(r) + '）'
        break
    }
  } else {
    const unit = p.hand.splice(
      p.hand.findIndex((u) => u.uid === m.uid),
      1
    )[0]
    id = unit.id
    const c = cards[id]
    label = c.name
    switch (c.skill) {
      case '替': {
        const returned = p[r].units.splice(
          p[r].units.findIndex((u) => u.uid === m.target),
          1
        )[0]
        p.hand.push(returned)
        label += ' → ' + cards[returned.id].name
        break
      }
      case '酒':
        p[r].boost += 2
        label += '（' + r + '）'
        break
      case '雪':
        g.weather.地 = true
        break
      case '雨':
        g.weather.天 = true
        break
      case '晴':
        g.weather = { 地: false, 天: false }
        break
      case '客':
        q[c.row!].units.push(unit)
        draw(p, 2)
        label += '・客'
        break
      default:
        p[c.row!].units.push(unit)
        label += '（' + c.row + '）'
    }
  }
  if (!choosing && p.koi === 'pending') {
    p.koi = id !== undefined && cards[id].row ? 'success' : 'miss'
    label += p.koi === 'success' ? '　こいこい成功 ＋5' : '　こいこい不成立 ＋0'
  }
  g.sequence++
  g.last = { move: m, side: s, label, id }
  g.log.push(who[s] + '　' + label)
  if (choosing) return g
  if (p.passed && q.passed) finishRound(g)
  else if (!q.passed) g.turn = t
  if (id !== undefined && cards[id].row) {
    // A guest may complete the receiving side's two rows.
    const owner = cards[id].skill === '客' ? t : s
    const field = g.players[owner]
    if (!field.passed && field.koi === 'ready' && field.地.units.length && field.天.units.length) {
      g.afterChoice = g.turn
      g.turn = owner
    }
  }
  return g
}
export function play(game: Game, move: Move) {
  const legal = moves(game).find(
    (m) => m.kind === move.kind && m.uid === move.uid && m.target === move.target && m.row === move.row
  )
  return legal ? apply(game, legal) : game
}

// Evaluate actual score changes, including simultaneous effects on both rows.
// The CPU considers only visible pieces, the opponent's hand size and its own hand.
const pass: Move = { kind: 'pass' }
export function cpuMove(g: Game): Move {
  const [q, p] = g.players,
    diff = score(g, 1) - score(g, 0)
  const late = q.wins === 1,
    spare = p.hand.length - q.hand.length
  if (g.afterChoice !== undefined) {
    const canContinue = p.hand.some((u) => isUnit(u) && cards[u.id].skill !== '客')
    const conserve = q.passed ? diff + 2 > 0 : diff >= 6 || (!late && p.hand.length <= 2 && diff >= 0)
    return { kind: canContinue && !conserve ? 'koikoi' : 'agari' }
  }
  if (q.passed && diff > 0) return pass
  const options = moves(g)
    .filter((m) => m.kind !== 'pass')
    .map((m) => {
      const c = p.hand.find((u) => u.uid === m.uid)
      const card = c && cards[c.id]
      const skill: Skill | undefined = card?.skill
      const sim = apply(g, m, true)
      const guaranteed = sim.afterChoice === undefined ? 0 : sim.turn === 1 ? 2 : -2
      const gain = score(sim, 1) - score(sim, 0) - diff + guaranteed
      const draw = skill === '客' || (m.kind === 'leader' && p.s === 'autumn')
      const pair = skill === '役' && p.hand.some((u) => u.uid !== c!.uid && u.id === c!.id)
      let utility = gain
      if (draw) utility += skill === '客' ? 18 : 11
      if (pair) utility += 6
      if (m.kind === 'leader' && !draw && !late && gain < 6) utility -= 7
      if ((skill === '雨' || skill === '雪' || skill === '晴') && gain < 5 && !late) utility -= 4
      if (skill === '替' && !late && diff + gain > 0 && spare < 0 && !q.passed) utility = 6
      if (card?.row && skill !== '客' && !late && !q.passed && diff >= 0) utility -= card.power * 0.38
      return { m, utility, gain, draw }
    })
  if (!options.length) return pass
  options.sort((a, b) => b.utility - a.utility)
  if (q.passed) {
    const win = options.filter((o) => o.gain + diff > 0).sort((a, b) => a.gain - b.gain)[0]
    if (win) return win.m
    if (diff === 0 && p.wins > q.wins) return pass
  }
  const best = options[0]
  if (!late) {
    if (diff < -12 && best.gain + diff < -6 && !best.draw) return pass
    if (!q.passed && diff >= 9 && spare <= 0 && !best.draw) return pass
    if (!q.passed && diff < 0 && spare <= -2 && !best.draw) return pass
    if (!q.passed && p.hand.length <= 2 && diff > 0) return pass
  }
  if (best.utility > 0) return best.m
  // A seemingly weak unit can still break a tie or enable a later boost.
  const positive = options.find((o) => o.gain > 0)
  if (positive && (late || diff <= 0)) return positive.m
  return pass
}
