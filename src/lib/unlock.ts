// What a closed region waits for, in words: one place for every screen that says it.
import { LEAGUES, lineup } from '../../core/gyms.ts'
import { GRADUATES_PER_REGION, REGIONS } from '../../core/rules.ts'
import type { Game } from '../../core/fold.ts'

/**
 * `who`: what opens, when the line stands alone. In the journey a Champion beaten opens the next region. Before it, and for a Champion who fell before that
 * rule, it also takes Pokemon fully trained; somebody between the two leagues of such a region can open it either way (core/fold.ts reopen).
 */
export function opensWhen(game: Pick<Game, 'league' | 'graduates' | 'partner'>, region: number, who = ''): string {
  const { league } = game, need = (region - 1) * GRADUATES_PER_REGION, have = game.graduates.length + (game.partner.graduated ? 1 : 0), before = REGIONS[region - 2], opens = who ? `${who} opens` : 'Opens'
  if (region < 2) return `${opens} with the Gym.`
  if (!league.fight) return league.beaten >= region - 1 ? `${opens} with ${need} fully trained Pokémon. You have ${have}.` : `${opens} when the ${before} league is beaten and ${need} Pokémon are fully trained. You have ${have}.`
  if (league.beaten < region - 1) return `${opens} when you beat the ${before} Champion.`
  const next = league.waiting ? undefined : LEAGUES[league.index]
  return `${opens} with ${need} fully trained Pokémon${next ? `, or when you beat ${lineup(next).at(-1)!.name}` : ''}. You have ${have}.`
}
