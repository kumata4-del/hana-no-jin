import { cards, guardians, prize, seasons, type Profile } from './cards.ts'
import type { Game } from './game.ts'

export const stampCount = (p: Profile) => seasons.reduce((sum, s) => sum + p.stamps[s].length, 0)

export function titles(p: Profile) {
  return [
    { name: '初陣の花', goal: '初めて勝利する', earned: p.wins >= 1 },
    { name: '花の連舞', goal: '3連勝する', earned: p.bestStreak >= 3 },
    { name: '百花繚乱', goal: '一局の戦力が50以上', earned: p.bestScore >= 50 },
    {
      name: '四神の友',
      goal: '四神札を1枚手に入れる',
      earned: seasons.some((s) => p.owned.includes(guardians[s])),
    },
    { name: '風林火山', goal: '5連勝する', earned: p.bestStreak >= 5 },
    { name: '四季の覇者', goal: '勝印を16個集める', earned: stampCount(p) === 16 },
    { name: '花札の蒐集家', goal: '札図鑑を完成させる', earned: p.owned.length === cards.length },
    { name: '花ノ名人', goal: '通算30勝する', earned: p.wins >= 30 },
  ]
}

export type Report = {
  rewards: number[]
  newStamp: boolean
  stamps: number
  newTitles: string[]
  complete: boolean
}

export function finishMatch(p: Profile, g: Game): { profile: Profile; report: Report } {
  if (g.phase !== 'over' || g.outcome === null) throw new Error('対局はまだ終了していません')
  const [{ s }, { s: rival }] = g.players
  const win = g.outcome === 0
  const streak = win ? p.streak + 1 : 0
  const newStamp = win && !p.stamps[s].includes(rival)
  const stamps = newStamp ? [...p.stamps[s], rival] : p.stamps[s]
  const rewards = win ? prize(p.owned, rival) : []
  if (newStamp && stamps.length === seasons.length && !p.owned.includes(guardians[s])) {
    rewards.push(guardians[s])
  }
  const profile: Profile = {
    ...p,
    wins: p.wins + Number(win),
    losses: p.losses + Number(g.outcome === 1),
    draws: p.draws + Number(g.outcome === 'tie'),
    owned: p.owned.concat(rewards),
    stamps: { ...p.stamps, [s]: stamps },
    streak,
    bestStreak: Math.max(p.bestStreak, streak),
    bestScore: Math.max(p.bestScore, g.bestScore),
  }
  const before = titles(p)
  const newTitles = titles(profile)
    .filter((t, i) => t.earned && !before[i].earned)
    .map((t) => t.name)
  return {
    profile,
    report: {
      rewards,
      newStamp,
      stamps: stamps.length,
      newTitles,
      complete: profile.owned.length === cards.length,
    },
  }
}
