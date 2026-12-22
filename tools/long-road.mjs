// Half a year of a new adventure, for what lies past Kanto: when each league ends, how long the next one keeps you waiting, and where the XP came from.
//   node tools/long-road.mjs <life of long-audit.mjs> [days] [starter]          minutes; nothing real is read or written
import { LEAGUES } from '../core/gyms.ts'
import { audit, LONG } from './long-audit.mjs'
import { everyone } from './long-player.mjs'
import { levelOf } from '../core/rules.ts'
const [name = 'steady', n = '180', who] = process.argv.slice(2); if (who) LONG[name].who = who
const a = audit(name, Number(n)), d = a.days.filter((x) => x.id === a.id), g = a.game, gyms = g.trips.log.filter((x) => x.gym), sum = (l) => l.reduce((k, x) => k + (x.xp ?? 0), 0)
console.log(`== ${name}, ${LONG[name].who}, ${n} days: ${a.bad.length ? `${a.bad.length} WRONG ${a.bad.slice(0, 3)}` : 'nothing wrong'}`)
console.log('   leagues', LEAGUES.map((l, i) => { const at = d.filter((x) => x.league === i), wait = at.filter((x) => x.waiting && x.i > 2).length; return at.length ? `${l.name}: from day ${at[0].i}, best Lv ${at[0].best}, ${at[0].trained} trained${wait ? `, WAITED ${wait} days` : ''}` : null }).filter(Boolean).join(' | '))
console.log('   by day', [30, 60, 90, 120, 150, 180].filter((x) => x <= d.length).map((x) => { const y = d[x - 1]; return `${x}: ${y.badges} badges, best ${y.best}, foe ${y.foe}, ${y.trained} trained` }).join(' | '))
let gap = 0, most = 0, from = 0, at = 0; for (let i = 1; i < d.length; i++) { gap = d[i].road === d[i - 1].road ? gap + 1 : 0; if (gap > most) { most = gap; at = d[i].i; from = d[i].road } }
console.log(`   longest at one leader ${most} days (${from}, to day ${at}) | gyms won ${gyms.filter((x) => x.how === 'won').length}, lost ${gyms.filter((x) => x.how === 'lost').length} | XP to each who fought: lost gyms ${sum(gyms.filter((x) => x.how !== 'won'))}, won gyms ${sum(gyms.filter((x) => x.how === 'won'))}, everything else ${sum(g.trips.log.filter((x) => !x.gym))}`)
console.log('   team', everyone(g).map((m) => `${m.form} ${levelOf(m.xp)}${m.graduated ? '*' : ''}`).sort((x, y) => parseInt(y.split(' ')[1]) - parseInt(x.split(' ')[1])).slice(0, 8).join(', '))
