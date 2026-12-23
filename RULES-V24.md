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
- Until it opens, the screens are the ones from before. The invitation is shown in every build since the release on 23 Dec 2026 (`VITE_JOURNEY=0` builds without it).
- `?fixture=late&journey=off` shows the old game and the invitation.

## Endurance and the second wind (`core/fitness.ts`, `core/trips.ts`)

Cardio is read from Google Health by Life OS (`lifeos/bridge/cardio.ts`), or done in Strong (`core/cardio.ts`). A session both of them saw is one: the day has the larger of the two readings, never the sum. It is kept apart from Strength (Strong) and Movement (steps): steps never make cardio.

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
- A trip trains the three who go: 18 + 3 x the foe's level XP, half for whoever did not fight, and for a fight not won: against a trainer or a legend, by the damage done (as for a leader, below) and nothing for leaving; against any other wild one, half, or nothing if you leave before the first move. A record from before this rule pays half, as it did (`fair` on the trip, and a legend's numbers below `LAIR_FAIR_N`). Anyone but the partner stops
  one short of fully trained. They evolve when you say so.

## A new adventure (`core/adventure.ts`, `src/world/Adventures.tsx`)

- A new game beside the one you have, chosen on the trainer card (Goals) or where the journey is offered, with Bulbasaur, Charmander or Squirtle. It is never begun by itself.
- **Nothing is cleared.** One row in the ledger says which adventure the days belong to from the next morning on. It opens the morning after the server has the row, never the same day.
- **Each day belongs to one adventure.** What you do that day counts in it and in no other. The one not being played rests: its days stop, and if you go back it goes on from where it was, with nothing run out, left or broken.
- **What is real is shared:** habits, workouts, lessons, guitar, sleep, steps, water and food, and everything they are compared with (a record in Strong is still against every lift there ever was).
- **What is done in a game is not.** An action in any adventure but the first is sent in an envelope that names it, so it cannot be read in another, whichever is being played when it arrives. An app from before this reads an envelope as nothing.
- A choice names the adventure it was made over. One made over an adventure that has since moved on is dropped, so a phone that was offline cannot begin a second one on top of the first.
- What a phone remembers about a game (news told, the last three out, a fight half way) is kept for each adventure by itself (`src/lib/mine.ts`).
- A resting adventure can be looked at. Nothing in it can be done, and looking writes nothing.
- Day one: one Pokemon at level 1, an empty Bag, no coins or gems, three trips, and nothing for any day before it.
- An empty day costs nothing in a new adventure: no XP fades, the leader wins nothing back, and the Pokemon by the camp waits.
- The first wild fights, with nobody but the starter: a wild one's hits come to 30%, it stays a turn longer, and a move it would resist is an ordinary one. It ends with the first catch, or at level 12. The ball is no surer than any other (`tools/first-catch.mjs`).

### What opens, and when (`core/doors.ts`)

| | Opens with |
|---|---|
| Dewfall Village: Mart, garden | your first catch, at once |
| The Gym, Redstep Halt | three of you together |
| The Nursery, with an egg | one favour done for Dewfall |
| The Lab | more than six of you |
| The Den | your first badge |
| The Frontier | three badges |
| The Forge | your first shard |
| Legends | your first key |

After the village, at most one opens a morning, and a scene of its own says so right after the morning report (`src/world/News.tsx`). Nothing that is open closes again. Until a place opens, nothing is earned there unseen: no Symbols, no research. A place that is shut says what opens it, and how far that is.

## Leaders' challenges (`core/trials.ts`, `src/world/Trials.tsx`)

- With eight badges, ten people you have beaten each ask for a team made a certain way: a shared type, no type in common, nobody grown, old friends (60 hearts), one home, nobody with an easy answer to Psychic, nobody who resists Fire, new faces, hatched or revived, and three who have each won a challenge.
- Yours stand at level 50; theirs 4 to 14 above. A try costs one trip. Each is won once: 300 coins and 12 gems, and a Comet Shard besides for the fifth and the tenth (40 gems for the tenth). No XP.
- The rule is judged by the Pokemon as they are in the game, never by what a record claims.

## Mega Evolution in a battle (`core/battle.ts` MEGA_TURNS, `src/world/MegaChoice.tsx`)

- Once a battle, with the move you make that turn (`g0` to `g3`; `g0.1` for the second of two stones). Any forged stone works on any day.
- It moves first that turn, shakes off a status and anything lowered, and keeps what was built up. Types and strength change; the moves and the health do not.
- It lasts three turns, counted only while it stands in the fight, so it can be called back with turns kept. On a day its stone is on the Momentum row it lasts the whole battle.
- Before you say so, the screen shows its new types, each strength as a bar, and what every move would now do.
- A record from before this holds the Mega as the form that walked in, and plays exactly as it did.
- In the den it is Mega Evolution or Dynamax for one Pokemon, never both. The Palace allows neither.

## Gyms (`core/gymfight.ts`, `src/world/Gym.tsx`)

- **A leader never changes.** Every team and its levels are written down by league, place and lap (`TEAMS`, `gymLevel`): Brock stands at 9 and 10, Blue at 44 to 46, Geeta at 98 to 100. Not a loss, not work, not idle days, not your own strength moves them. A Rematch lap stands at 94 and up.
- The badge is won **in a battle and only there**, at any time, for one trip. You train, come back, and beat the same three.
- Work strengthens you, not them: trips, XP, and what the day's pillars lend to every fight. **Rush** trains the three behind the partner, a third of its worth each.
- A loss costs the trip and nothing else. Whoever went learns from what they wore off the leader's team: half of what a win pays for it at the very most, never as if the foe stood more than ten levels above them (`lossXp`, `core/trips.ts`). Somebody far too weak learns next to nothing, and running away teaches nothing. A loss already recorded (a number below `GYM_FAIR_N`) keeps what it paid. The gym says how near the last try was, what the one left standing is weak to, and what your best was then and is now.
- Whoever is fully trained goes on learning from fights, at half the pace, up to level 100: there is always further to train.
- A challenge made under the older rule keeps the levels it was fought at (its number is below `GYM_FIXED_N`) and is paid as it was. For a new one the levels in the record are ignored: the written ones are fought.
- Each of a league's eight gyms teaches one thing: types, cover, speed, conditions, home ground, teamwork, a giant or Mega at the end, everything. The Elite Four and Champions reuse them.
- Every league has its own teams: a signature Pokemon each and two more, written down. A win is recorded against that team, so a team already met must not be edited.
- **Beating a champion opens the next region**, with nobody fully trained if it comes to that: the leaders ahead stand at levels that ask for a trained team by themselves. It used to need two fully trained for each region as well. Leagues won before this rule wait as they did, and what is open never closes.
- `node tools/gym-odds.mjs [league]` prints the chance of winning by how far your best stands from theirs.

## The Battle Frontier (`core/arena.ts`, `core/halls.ts`, `src/world/{Frontier,Halls,HallBits}.tsx`)

- There is one of each thing to hold. A prize you already have is paid as its price in gems.
An island with seven halls. Everyone is at level 50. A run is seven steps, costs one trip at the first, and waits for you on any device. No XP, no hearts, no edges from today's work.

| Hall | Badges | What it asks |
|---|---|---|
| Tower | 3 | The same three, seven floors, healed between |
| Factory | 5 | Rent three of six; after a win, trade one for one you beat |
| Dome | 7 | You see the next round too. Any three each time, nobody more than four times |
| Arena | 9 | Three turns to a pair, then judges: who attacked, how well it landed, who is less hurt. No switching |
| Palace | 11 | You ask for an attack, care or a trick; each answers by its temper (from its nature), which being hurt changes. The odds are on the buttons |
| Pike | 13 | Three doors in each hall, with a true but incomplete hint at each. Nothing heals unless you find a rest |
| Pyramid | 16 | Three ways down, darker ones holding more foes and more finds. Health and finds carry on. Climb out with the pot, or go on; falling costs half of it |

- Three, five and seven in a run pay once ever. The seventh is each hall's own: Comet Shard, Amulet Coin, Lucky Punch, Expert Belt, Soothe Bell, Old Charm, Rocky Helmet.
- Winning a hall is **silver**, and from then on everybody in it is stronger. Winning it again is **gold**: 40 gems and a Comet Shard, once.
- A win pays 45 coins (Pyramid: only what its pot holds, up to 780).
- The Symbols, and the one key a week they allow, still come from real days (`src/world/Symbols.tsx`).

## Towns and favours (`core/towns.ts`, `src/world/Town.tsx`)

- Dewfall Village (Mart, Lab, Nursery, Garden), Redstep Halt (Gym, Den), Cinder Gate (Forge, Frontier). They replace the eight pins on the map.
- Somebody in each asks for one thing: go somewhere, win, win with a type, meet who lives there, or hand over berries. Trips are counted by themselves; only handing over is a tap.
- There is no deadline. Thanks (90 to 150 coins and a few balls or a Rare Candy) wait in Collect, and the next is asked the morning after. The fifth in a town gives 10 gems, 3 Rare Candies and a keepsake.

## The night (`core/towns.ts` nightFind, `src/world/Morning.tsx`)

- Every morning but the first: a berry or two, 30 to 60 coins, a ball, or a stranger who passed by and is now in the Dex as seen.
- It never asks how you slept. A sleep score of 75 or more adds one berry; a poor or missing one takes nothing.
- The report shows once a day across devices, with the egg and, when there is one, something worth remembering from a week to a year ago today.

## Things to hold, and teams (`core/gear.ts`)

- There is one of each held item, so who holds it is the choice. It works in every fight of a journey day; what it does through the day for the partner is as it was.
- Five teams can be kept with a name. A Pokémon sent away drops out of them.

## Legends (`core/quests.ts`)

- A Legend key starts a search instead of calling its legend to the camp. Any trip to the place where it lives finds one sign; with all of them found, it is in its lair.
- What a fight takes off it stays off, and teaches once: a try pays only for the damage done in that try. Above half it hardly looks at a ball; below, it hits a fifth harder and a ball holds twice as well. A search given up returns the key.
- Each place keeps marks: five trips, a trainer beaten, and the ones who live there met. All three pay 10 gems once; every place of a region pays 50.

## The Max Den (`core/raid.ts`, `core/dynamax.ts`)

- A new giant every Monday, three stars, each paid once a week. A loss costs the trip and nothing else.
- Twice its HP, a wall at two thirds and at one third, fifteen turns. A heavy hit splashes the bench unless it is blocked. One of yours may Dynamax once, for three turns.
- The week's quest, worked at with real tasks, stands beside it unchanged.
- A Pokemon's own Gigantamax form does one thing growing alone cannot: keeps hurting for three turns, takes four pieces off a wall, heals everyone a sixth, always lands its status,
  goes through a wall undimmed, or stops the next heavy hit (`GMAX`, one for every form that has one).
- The last turn is written to the ledger before it is played, as in every other battle.

## Contests (`core/contest.ts`)

Life OS says how much of each part of looking after yourself was done on a day (skin, hair, body, smile: 0 to 1), never what it was. A part done to 0.6 or more is a day for its contest: Beauty, Coolness, Toughness, Cuteness. Ribbons come at 7, 21, 50 and 100 days (hair: 3, 9, 21, 43), counted all told, never in a row, and pay coins, gems and a small thing. A day with everything that was due is one heart for the partner. No battle, trip or level is touched. Chores (cleaning, charging) are not in it and stay at the smallest reward.

## The ground you walk (`src/world/over/`)

The map from near to. Walking on it is free and pays nothing. Only open places can be entered. About one tile of tall grass in forty stirs each day while a trip is waiting: stepping in opens that place's trail, where the trip is spent as always.

## Home (`src/world/{Nursery,Garden,Lab,Mart,Trainer}.tsx`)

- What pays has not changed: steps warm eggs, the first water of a day ripens one harvest, the first logged meal opens one picnic. More pays nothing more, and nothing dies.
- A harvest is one berry. Each bed names its berry and grows its own plant; the number of that berry in your Bag is shown when you choose the bed.
- The journal and the shelf store nothing: both are read from the game's history and from what Arbor's and Woodshed's evidence adds up to (`core/deeds.ts` in each). Those milestones pay nothing. Watching an evolution or a hatch again writes nothing.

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
- Rows sent up together share the server's stamp, so the device's clock and then the row's id decide between them (`core/order.ts`): an open phone and a fresh one now read the same order.
- A trip whose number is ahead of the count still stands (a correction to an earlier day can void one, and must not strand the ones after it).
- A fight with the Pokemon by the camp names the day it came. If it has gone since, nothing is caught twice and its successor is not touched.
- A tick taken back never takes a trip or a catch away: the count goes below nothing and the next trips pay it back.
- A fight left half way is kept on the device and picked up where it was, by the rule it was begun under, a leader's and a legend's too.
- Every day before the journey folds exactly as the live game folds it (`core/oracle.test.ts`, `core/journey.test.ts` against `tests/before/live.json`).

## Measured, on the owner's days from 25 Nov to 22 Dec

A plain player who takes every trip and sends the strongest: 62 trips in 28 days, about five turns a fight, about nine in ten common and three in four uncommon
Pokemon held, half the rare. The first numbers caught every one in 3.5 turns; they were changed because of it.

## The screens (`src/world/`)

Bag, Party, Camp, Map, Dex, with the trainer card behind the portrait. `?classic` opens the screens from before.

Every screen of a begun journey is new. The old Gym, Den, Frontier and Mart panels are only reached by a game whose journey has not begun, and by `?classic`.

`?go=<room or tab>` opens one directly (garden, nursery, forge, lab, mart, gym, boss, trainer, day, frontier, quests, dewfall, halt, gate, trials, map, party, bag, dex), for links from Life OS.

## Your room (`core/room.ts`, `src/world/{Trainer,MyRoom,Lookout}.tsx`)

- The trainer card has a room: keepsakes, badges and Pokemon stand in it, and it arranges itself until something is moved by hand. The view, the rug and the lamp can be changed.
- It is one `item_use` row (`what: 'room'`), the newest wins, and it pays nothing and changes no rule.
- The Level Road is a drawn road on the same card (`HeartRoad.tsx`).
- Which trainer you are is chosen there. On another device a new adventure's trainer shows as Red until the device it was chosen on has opened the room once.

## Sound (`src/lib/{sfx.ts,sound/}`, `src/world/Sounds.tsx`)

- Everything is made in code; no sound files. The switches are under "How it works" on the trainer card, and are kept on the device.

## Places (`src/world/scenes/`)

- Every place, town and hall is painted in code on one pixel grid, by the hour of the day. Only pixel sprites are used for Pokemon, and nothing is drawn over them.
- A new place is one file there and one line in `scenes/index.ts`; `tools/scenes.test.mjs` paints them all at every size.
