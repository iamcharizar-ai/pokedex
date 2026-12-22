# Version 24: a world you go out into

Written and built 22 Dec 2026 from `ASTRA-MASTER-PLAN-OPUS.md` (workspace root). It covers that plan's phases 0 and 1 (for what is built here), 2, and the
phase 4 vertical slice: Life OS activity, camp, trail, encounter, battle, capture, party, one Pokemon, training, and back to the camp.

## The one-page version

> Walking and habits earn **trips**. A trip takes three of your Pokemon to a place on the map, where there are three ways on: something in the grass,
> something rarer, and a trainer or a find. You fight, catch, and everyone who went learns. Going out beside a closed place opens it.

Why trips, and why walking: on the owner's real ledger (81 days) pillars were done on 36 days, 6 Pokemon were caught, and the last wild one had stood
untouched for 16 days, while steps were read on 73 days at about 8,000 a day. The most dependable thing they do had almost no effect on the game.

| Real life | What it does |
|---|---|
| 5,000 steps | 1 trip (2 a day at most) |
| A pillar done (code, gym, Arbor, guitar) | 1 trip each |
| Half the day's habits | 1 trip |
| 15 minutes of recorded cardio | 1 **second wind** (3 in any seven days at most; 2 wait overnight; the first morning has one) |
| Not going | Nothing is taken. Up to 6 trips wait overnight |

Everything version 22 and 23 pay (partner XP, tracks, the boss, the Lab, Momentum, the garden) is unchanged. Leaders and the Forge changed: see below.

## When it begins (`core/journey.ts`)

No date in the code. The player chooses to begin, and that is one row in the shared ledger (`item_use`, `what: 'journey'`) which the Pokédex, Life OS and its snapshot all read.

- It opens the **morning after the server took the row**, by the player's own date. The day it was chosen is finished by the old rules, so a leader beaten by work that day stays beaten.
- Only a row the server has stamped counts. One that waited in an offline phone opens the journey after it arrives, never back over days already played. The first row stands.
- Badges, coins, gems, items, Pokémon and rewards waiting in Collect all carry over: old days are never folded by new rules.
- Correcting an old day after the cutover can no longer strand later badges: a leader fought from a place the player had reached counts whoever stood before them as beaten (three at most).
- Until it opens, the screens are the ones from before. The invitation is only shown when the build has `VITE_JOURNEY=1` (or on a fixture, or in development). **It is not set anywhere.**
- `?fixture=late&journey=off` shows the old game and the invitation.

## Endurance and the second wind (`core/fitness.ts`, `core/trips.ts`)

Cardio is read from Google Health by Life OS (`lifeos/bridge/cardio.ts`). It is kept apart from Strength (Strong) and Movement (steps): steps never make cardio.

A second wind is spent as you set out, and makes you say what the trip is for:

- **Go far**: the same path past its turning. Uncommon and rare ones, 1 to 3 levels stronger (by your strongest), and better finds.
- **All roads**: an ordinary trip that also finds every road out of the place, instead of three trips.
- Or keep it.

One a day, three in any seven days, whatever the length: an extra session is for you, not for the game. Rest costs nothing. A day not read is unknown, not missed. If a session is
deleted later (it has to be missing from two reads six hours apart), the trip it paid for stands and the next second wind pays it back. The dials are a picture only: they pay nothing. `node tools/trip-odds.mjs` prints how near and far come out.

## Battles (`core/battle.ts`, `core/moves.ts`)

- Four numbers (HP, Attack, Defence, Speed) from the real base stats; the whole type chart, with resistance and no effect.
- Four moves each, learnt by level, chosen on the Pokemon's page: a **light** hit (always there), a **heavy** one (2 uses), something that is not damage, Protect.
- You see what the foe is about to do. Block a heavy hit and it is left **open** (the next hit is half as strong again).
- A wild Pokemon leaves after 5 turns (legendary 8). It is never knocked out: worn out, any ball holds it. The chance is on the button before you throw.
- The one by your camp keeps the damage of a fight that did not end in a catch, and starts a fight as worn down as your habits have made it.
- Today's work gives an edge that changes a choice, never the result by itself: gym one more heavy use, 8,000 steps two more turns, code shows the planned move,
  Arbor a free switch, guitar no missed tricks, a good night halves the first hit.
- Caught Pokemon join at Lv 5 + badges (15 at most, always before they evolve). The Lab counts only what they learn after joining.
- A trip trains the three who go: 18 + 3 x the foe's level XP, half for whoever did not fight, half for a fight not won, nothing for one never begun. Anyone but the partner stops
  one short of fully trained. They evolve when you say so.

## Gyms (`core/gymfight.ts`, `src/world/Gym.tsx`)

- Each day's pillars lower the leader's **guard** exactly as they used to take HP. The guard is levels: untouched, their team is 6 levels over their mark; worn to nothing, it is at it.
- The badge is won **in a battle**, at any time, for one trip. Work past an empty guard goes on to the next leader (up to half of theirs), so waiting to fight wastes little.
- Losing takes nothing but the trip, and wears the guard by 15%. There is no waiting to try again. The gym says how near the last try was and what the one left standing is weak to.
- Each of a league's eight gyms teaches one thing: types, cover, speed, conditions, home ground, teamwork, a giant or Mega at the end, everything. The Elite Four and Champions reuse them.
- Every league has its own teams: a signature Pokemon each, the others picked once from the leader's type.
- A Pokemon whose Mega Stone is on the Momentum row that day goes into every battle as its Mega.
- `node tools/gym-odds.mjs` prints how they come out. In Kanto, a player who only hits hardest with a middling team mostly loses to a full guard and mostly wins with it down.

## The Battle Tower and the Battle Factory (`core/arena.ts`, `src/world/Frontier.tsx`)

- Seven fights in a row, everyone at level 50, healed between fights. A run costs one trip, at its first fight, and waits for you between floors on any device.
- **Tower** (3 badges): your own three, the same three to the end, one legend at most. **Factory** (5 badges): rent three of six; after each win one may be traded for one you beat.
- A win pays 45 coins. Three, five and seven in a row pay a prize once ever each: 2 Rare Candies, 5 Ultra Balls, a Comet Shard, with 10, 15 and 30 gems.
- No XP, no hearts, no edges from today's work: it is won by playing. The Symbols and legend keys that real days earn are as they were, below the two doors.
- `node tools/arena-odds.mjs` prints how far a player who only hits hardest gets.

## The Forge (`core/facets.ts`, `src/world/forge/`)

- A shard is set in one named place of one stone and leaves the Bag there and then: a third of the real stone appears and stays, on every device.
- It can be taken back whole until the stone is forged. A place already filled takes nothing, so a double tap or a second device spends one shard.
- Three facets, the Key Stone, a trained Best Friend and 1,500 coins: the Key Stone is set by hand, and that is the only moment the fee is paid.
- What was forged, when and from what stays on the Pokemon, and the forging can be watched again. Stones forged before are untouched.

## How it is kept honest

- A trip is one `item_use` row (`what: 'trip'`): who went and at what level, what stood there, and the choices. Never the result. The fold runs the battle again.
- The levels are written down because a habit ticked later the same day raises them and must not rewrite a fight already fought.
- Trips are numbered. The same number twice (sent twice, or two devices) counts once, the first one.
- A ball or berry that was not in the Bag when the trip is replayed is passed over: it catches nothing and is not paid for. Three plain balls come with a trip, never a fourth.
- A trip whose number is ahead of the count still stands (a correction to an earlier day can void one, and must not strand the ones after it).
- A fight with the Pokemon by the camp names the day it came. If it has gone since, nothing is caught twice and its successor is not touched.
- A tick taken back never takes a trip or a catch away: the count goes below nothing and the next trips pay it back.
- A fight left half way is kept on the device and picked up where it was.
- Every day before the journey folds exactly as the live game folds it (`core/oracle.test.ts`, `core/journey.test.ts` against `tests/before/live.json`).

## Measured, on the owner's days from 25 Nov to 22 Dec

A plain player who takes every trip and sends the strongest: 62 trips in 28 days, about five turns a fight, about nine in ten common and three in four uncommon
Pokemon held, half the rare. The first numbers caught every one in 3.5 turns; they were changed because of it.

## The screens (`src/world/`)

Bag, Party, Camp, Map, Dex, with the trainer card behind the portrait. `?classic` opens the screens from before.

| Rebuilt | Still the old panel inside a new room |
|---|---|
| Camp, trail, battle, result, map, party and storage, one Pokemon (about, moves, growth, story) | Bag contents, Mart, Forge, Lab, Nursery, Garden, Gym, Den, Frontier, Dex, trainer card |

`?go=<room or tab>` opens one directly (garden, nursery, forge, lab, mart, gym, boss, trainer, day, frontier, map, party, bag, dex), for links from Life OS.

## Not built yet

The Forge workshop with shards placed one at a time,
real gym and raid battles, the Frontier's own challenges, the nursery and garden as places, overnight reports, keepsakes room.
