import type { Season } from './cards'
export type Slot = 'board_frame' | 'card_body' | 'gem_token' | 'sake_cup' | `season_prop_${Season}`
export type Asset = { file: string; scale: number; yaw: number; lift: number }
function slot(name: Slot): Asset {
  return { file: '/assets/models/' + name + '.glb', scale: 1, yaw: 0, lift: 0 }
}
export const assetConfig: Record<Slot, Asset> = {
  board_frame: slot('board_frame'),
  card_body: slot('card_body'),
  gem_token: slot('gem_token'),
  sake_cup: slot('sake_cup'),
  season_prop_spring: slot('season_prop_spring'),
  season_prop_summer: slot('season_prop_summer'),
  season_prop_autumn: slot('season_prop_autumn'),
  season_prop_winter: slot('season_prop_winter'),
}
