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

Everything version 22 and 23 pay (partner XP, tracks, leaders, the boss, the Lab, Momentum, the garden) is unchanged.

## Endurance and the second wind (`core/fitness.ts`, `core/trips.ts`)

Cardio is read from Google Health by Life OS (`lifeos/bridge/cardio.ts`). It is kept apart from Strength (Strong) and Movement (steps): steps never make cardio.

A second wind is spent as you set out, and makes you say what the trip is for:

- **Go far**: the same path past its turning. Uncommon and rare ones, 1 to 3 levels stronger (by your strongest), and better finds.
- **All roads**: an ordinary trip that also finds every road out of the place, instead of three trips.
- Or keep it.

One a day, three in any seven days, whatever the length: an extra session is for you, not for the game. Rest costs nothing. A day not read is unknown, not missed. If a session is
deleted later, the trip it paid for stands and the next second wind pays it back. The dials are a picture only: they pay nothing. `node tools/trip-odds.mjs` prints how near and far come out.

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

## How it is kept honest

- A trip is one `item_use` row (`what: 'trip'`): who went and at what level, what stood there, and the choices. Never the result. The fold runs the battle again.
- The levels are written down because a habit ticked later the same day raises them and must not rewrite a fight already fought.
- Trips are numbered. The same number twice (sent twice, or two devices) counts once, the first one.
- A ball or berry that was not in the Bag when the trip is replayed is passed over: it catches nothing and is not paid for. Three plain balls come with a trip, never a fourth.
- A trip whose number is ahead of the count still stands (a correction to an earlier day can void one, and must not strand the ones after it).
- A fight with the Pokemon by the camp names the day it came. If it has gone since, nothing is caught twice and its successor is not touched.
- A tick taken back never takes a trip or a catch away: the count goes below nothing and the next trips pay it back.
- A fight left half way is kept on the device and picked up where it was.
- `V24_START` is 2026-12-22. Every earlier day folds exactly as before (`core/oracle.test.ts`, `core/fixtures/golden.json`).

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
