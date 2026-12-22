// How a plain player fares in the leaders' challenges with the best of a few made-up teams for each.   node tools/trial-odds.mjs [levels above 50]     nothing read or written
import { kitOf } from '../core/moves.ts'
import { SPECIES } from '../core/species.ts'
import { TRIAL_IDS, TRIALS, trialFoes, trialNumber } from '../core/trials.ts'
import { setupOf } from '../core/trips.ts'
import { play } from './player.mjs'
const UP = process.argv[2] ? Number(process.argv[2]) : undefined // levels above fifty, to try another number
const TEAMS = {
  kin: ['blastoise vaporeon poliwrath', 'venusaur vileplume victreebel', 'pidgeot fearow dodrio'], small: ['ivysaur pikachu gloom', 'eevee growlithe machoke', 'weepinbell nidorino haunter'], motley: ['sandslash venusaur alakazam', 'golem jolteon clefable', 'pidgeot raichu blastoise'],
  friends: ['charizard pidgeot clefable', 'arcanine gengar persian'], neighbours: ['golem onix dugtrio', 'pidgeot persian raticate', 'blastoise starmie lapras'], plain: ['persian charizard snorlax', 'raichu pidgeot clefable'], wind: ['raichu persian machamp', 'venusaur clefable alakazam', 'pidgeot gengar electabuzz'],
  fresh: ['blastoise venusaur lapras', 'persian raichu clefable', 'gyarados alakazam tangela'], raised: ['togekiss lucario electivire', 'kabutops aerodactyl omastar', 'magmar machamp clefable'], council: ['blastoise raichu clefable', 'charizard gengar golem', 'lapras alakazam arcanine'],
}
for (const id of TRIAL_IDS) {
  const out = []
  for (const team of TEAMS[id]) for (const mega of ['none', 'timed']) {
    let ok = 0; const N = 40, forms = team.split(' ')
    for (let t = 0; t < N; t++) if (play(setupOf({ v: 1, n: trialNumber(id, t), place: TRIALS[id].place, way: 0, squad: forms.map((form, i) => ({ uid: String(i), form, lv: 50, kit: kitOf(form, 50), ...(mega !== 'none' && SPECIES[form].m ? { megas: SPECIES[form].m } : {}) })), foes: trialFoes(id, UP), edges: [], acts: [] }, true), false, false, mega).over === 'won') ok++
    if (mega === 'none' || forms.some((f) => SPECIES[f].m)) out.push(`${forms.join('+')}${mega === 'none' ? '' : ' (Mega)'} ${Math.round((100 * ok) / N)}%`)
  }
  console.log(id.padEnd(11), out.join(' · '))
}
