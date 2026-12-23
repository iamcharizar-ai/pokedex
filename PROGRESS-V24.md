# Version 24 progress

**Released 23 Dec 2026.** All five apps run it (live since that day; `v24-journey` and each default branch are the same). The journey is offered in every build (`vite.config.ts`; `VITE_JOURNEY=0` builds without it). Notes further down that say “local commits only” or “before a release” are from before that.

## Since the release: what each new thing is, and where

**Everybody moves.** 238 Pokémon had only a still picture from the front (67 of them Mega or Gigantamax; those moved a little in battle and nowhere else), 5 shiny ones had none at all (a 404), and 239 were still from behind. `tools/animate/` puts them in motion part by part from rigs written by hand (its README says how). `make.py --all`, `--backs`, `--shiny`. The files travel with the app build (`ownSprites` in `vite.config.ts`), because the separate sprite library cannot be deployed from this PC. `tools/animate.test.mjs` fails if any form is ever still again.
**Ground you walk.** Zoom in on the map and it is a world from above: `src/world/over/` (`land.ts` the tiles, pure; `ground.ts`, `art.ts`, `walker.ts` the art, all of it ours; `scene.ts` what stands where; `Walk.tsx` the screen). It is made from the region's own shape (`region.ts`), so the two maps always agree. Nothing on it is free: stirring grass opens a trip, which still has to be earned. `tools/over.test.mjs`, `tools/walk-room.mjs`.
**Contests.** `core/contest.ts`: looking after yourself in Life OS wins ribbons (four contests, four ranks, by days all told), and a day with all of it is one heart for the partner. Never power. Only from the journey on.
**Not verified:** the walking world on a real phone (60 frames a second here), and the new loops beyond a look at four frames of each.

## See day one

```
cd pokedex
npm run fresh
```

It prints the links. Nothing real can be reached from it: the cloud is switched off whatever `.env.local` says.

- `?fixture=fresh` is day one, over a made-up five-month game. What you do is kept in that tab, and the yellow label has **Next day** (up to day 21) and ↺ to start over.
- `?fixture=fresh&day=0` is the evening before, in the old game: your face, Goals, Adventures, "Begin a new one beside it".
- `&starter=squirtle` or `bulbasaur` for somebody else. `npm run fresh -- --phone` opens it to a phone on the same Wi-Fi.

`node tools/newcomer.mjs light squirtle 14` prints a fortnight as a plain player lives it.

## What Claude built on 23 Dec

**The world, painted.** One set of brushes (`src/world/scenes/kit.ts`) and twelve new places, with the meadow moved onto it; three towns rebuilt; an inside for each of the Frontier's seven halls; every hour of the day. No 3D-looking model is left: 334 unused ones were removed (they are in git before `a3364b7`).

**Screens rebuilt:** trainer card and a room of your own, leaders' challenges, Today, Rumours, the morning, the Lab, the Forge's guidance to the next shard, and:

- **Big news** (`News.tsx`, `NewsShow.tsx`): a place opening, a badge, a region, a stone, a legend, each a full scene; when much has waited, two scenes and a board.
- **New roads** (`road` in `core/fold.ts`): finding a place used to be one line in a speech bubble. It is a scene now, with a window onto each place.
- **Collect** (`Collect.tsx`): a cloth on the grass in place of the dark sheet. Both write the same rows (`src/lib/claims.ts`).

**Battles:** every type has its own move effects, a throw worth watching, Mega Evolution, evolution and hatching as events, and sound made in code.

**Rules changed**

- Fair pay for every fight, wild ones and raids too. Old records keep what they paid.
- The camp suggests where to go: one new land a day, and elsewhere once everybody in a place is yours (`whereNext`, `src/world/outing.ts`). Before this a made-up player spent nine days in the first meadow.
- "Evolve" on the camp's main button is asked once for each Pokemon, and opens where it happens. Before, it stood in the way of everything else until you did it.

**Speed:** the first load went from 710 KB of script to 481 KB, gzipped; the rest follows once the camp is up, and is kept for offline.

## Played through

`tools/.cache/look/fortnight.mjs` (not in git) taps through a new adventure on a real screen: twelve days with Charmander (375x812) and Bulbasaur (320x568), then, with the road scenes, the camp's suggestions and the new Collect in place, eight days with Charmander (430x932) and Squirtle (320x568). No error and no dead end. Charmander loses to Brock on day 2 and beats him on day 5; Squirtle beats him on day 2 and is held up by Lt. Surge until day 8; Bulbasaur is held up by Erika. In eight days the camp led to seven places of thirteen.

What it found that no test had: the player kept in the first meadow, "Evolve" blocking the main button, openings announced twice, small notices over the morning report, and a move's name lying over the wild Pokemon on a 320x568 screen. All fixed.

## How to check it

- `npm test` in each repo.
- `node tools/rooms.mjs [how many at once] [name]`: every browser check of the world, side by side, each with its own cache.
- `node tools/a11y-world.mjs <fixture server> [1/3]`: small targets, missing names, anything wider than the screen.
- In `arbor/tools`: `switch-room`, `life-room`, `lesson-room`, `offline-room [app]`.

**Last run, 23 Dec:** 774 tests pass (Pokedex 592, Life OS 135, Arbor 30, Strong 12, Woodshed 5); all 22 room checks; every screen at four sizes in `a11y-world`; the built Pokedex and Life OS start with no servers, and take a new version only when it is whole; `switch-room`, `lesson-room` and `life-room`. `life-room` failed once under load, on a week closed twice in one breath: Life OS now saves that once.

## Before any release

- **It needs Rishab's word.**
- `npm run sprites:deploy` first: the rear animations live in `sprites/back-ani`, on the sprites' own project.
- **All five apps go together.** An old cached Life OS knows only Arbor's full published list and would un-tick Arbor after a short lesson. A push to the main branch of each is its deploy.
- Then `VITE_JOURNEY=1` on the Pokedex build.
- A phone still on an old app while a new adventure is played goes on showing the old game. What is done there on those days counts in neither.

## Not verified

- A real phone: speed, vibration, how the sound really sounds, a screen reader.
- The real game's history under these rules, or a live Google exercise reading.
- The classic screens' own `npm run shots` and `npm run a11y`.
- Known limit: which trainer you chose for a new adventure shows as Red on another device until the first one has opened the room.
- Obsidian: not authorised, not touched.

---

# Earlier record, as written for Astra

## This round: the same fair losses for trainers and legends

### What it does

A trainer or a legend that beats you now teaches by the damage you did, by the rule the leaders already had; leaving teaches nothing. XP to the best of the three, 40 teams each (80 for legends):

| Sent against | A fight not won paid | Pays now, average (range) | A win |
|---|---|---|---|
| Lv 1, a trainer at 45 | 152 | 5 (0 to 26) | 303 |
| Lv 8, a trainer at 13 | 56 | 18 (2 to 48) | 111 |
| Lv 24, a trainer at 24 | 92 | 60 (31 to 86) | 177 |
| Lv 50, a trainer at 51 | 170 | 134 (110 to 165) | 339 |
| Lv 1, a legend at 53 | 89 | 1 (0 to 15) | 177 |
| Lv 50, a legend at 53 | 89 | 50 (14 to 88) | 177 |

- **A trainer's record** carries `fair: true`, set in `tripTo` (`src/world/outing.ts`). One without it pays half, as before.
- **A legend's** is told by its number, as a leader's is (`LAIR_FAIR_N`, `core/quests.ts`), so `Quests.tsx` did not have to change. The wound from an earlier try is not paid for again. If the legend is the one to leave, when its turns run out, that is a fight seen through and pays for its damage; only you leaving pays nothing.
- **Fights already under way** are finished and paid as they were begun. That now holds for a leader's challenge kept from before the last round too, which used to be dropped.

### Words

`src/lib/unlock.ts` says what a closed region waits for, in one place, and `Gym`, `Dex` and `App` read it. In a journey: "Opens when you beat the Kanto Champion." Somebody whose Champion fell before that rule sees what is true for them: "Johto opens with 2 fully trained Pokémon. You have 0.", or, still in the Orange Islands, "or when you beat Drake". Before the journey the old rule is still told. A trained partner leading again is now counted, as the game always did. `Battle` says why nothing was learned, in two lines at most. Only text changed: no style, art or layout.

### Pace, as asked: unchanged

The same made-up player before and after. Badges by day 30, 60 and 90: light 5, 7, 8 both times; cardio 4, 8, 11 both times. Steady has 10 on day 30 both times; without a watch 8 on day 30 both times, then 10 instead of 11 on day 60. The first badge comes on the same day for every starter in three lives of a fortnight each (the light Charmander has none by day 14, before or after).

### Checked

- **748 tests pass**: Pokedex 566, Life OS 135, Arbor 30, Strong 12, Woodshed 5. Both apps typecheck.
- **Old and new replays agree.** Four histories written by the game as it was (34 to 60 days, 103 fights not won) were folded by the old rules, the new ones and Life OS's copy: the same game to the last field. `tools/fair-loss.test.mjs` keeps old and new records, pending fights, leaving, and Life OS's copy under test.
- **Isolated browsers**, on a copy of the project with its own cache and made-up data: `tools/loss-room.mjs` (new) walks out on a trainer and a legend, loses to a trainer, finishes three fights begun before the rule, reads the words for four kinds of save at 320 wide, and shows Life OS and the Pokedex at the same level after old losses and after new ones. Also passing: gym, raid, quest, town and arena rooms, and the switch between adventures with Life OS.
- `tools/quest-room.mjs` now hits the legend twice: its first hit misses by the new dice.
- The running preview's server was not touched, but it serves these files, so it shows the change on its own.
- **You were drawing `Gym.tsx` while I worked.** Only my two lines were changed in it; your new hall is there and was in the browser runs.
- Not tested: a real phone, sound, or real data.

### Open

1. **Other wild Pokemon and raids still pay half for a fight not won**, also when you leave after a move. You asked for trainers and legends only, so I left them.
2. On a 320 by 568 screen the two lines at the end of a fight touch the feet of the picture above. They did before; it is a layout matter, so yours.
3. A Champion beaten in a challenge begun before last round's rule, and finished now, still opens nothing by itself: it is paid as it was begun.

## The round before: honest losses, the road past Kanto, and Google Health

*(Points 1, 2 and 7 under its open questions are settled above; the pace, point 3, stays as it is.)*

Core, tests, docs and the health sync only. Nothing under `src/world`, no screen, style, art or worker was touched, and the running preview was left alone: the work was done in a copy and put in once, at the end.

### What a lost gym teaches

A loss now pays for what was worn off the leader's team: half of what a win pays for that much at the very most, and never as if a foe stood more than ten levels above whoever earns it (`lossXp`). Running away pays nothing; it used to pay half a win after two turns. XP to each who fought, 40 tries each:

| Sent against | A loss paid | A loss pays now | A win | A wild / a trainer at your own level |
|---|---|---|---|---|
| Lv 1s, Luana (50) | 248: Lv 1 to 6 | 1 | 495 | 21 / 42 |
| Lv 1s, Geeta (100) | 473 | 0 | 945 | 21 / 42 |
| Lv 8, Brock (10) | 47 | 11 | 93 | 42 / 84 |
| Lv 21, Agatha (41) | 207 | 27 | 414 | 81 / 162 |
| Lv 24, Sabrina (24) | 131 | 82 | 261 | 90 / 180 |
| Lv 50, Luana (50) | 248 | 179 | 495 | 168 / 336 |

So a close loss is worth about a wild fight, a trainer beaten is worth about twice that, and a win is the best of all. **Replay:** new challenges carry a new range of numbers (`GYM_FAIR_N`); a loss already in the ledger pays what it paid, to the point (tested).

The first badge, 24 lives: Bulbasaur and Squirtle still day 2 or 3 at the first try. Charmander day 4 to 9 in two to six tries (it was day 4 to 8).

### Half a year (`node tools/long-road.mjs <life>`)

180 days, one made-up player who trains when it is stuck. The same lives were also played with the old two-trained rule, and with lost gyms paying **nothing at all**.

| Life | Badges by day 30 / 90 / 180 | Regions reached | Longest at one leader | XP from lost gyms | Badges at 180 if losses paid nothing |
|---|---|---|---|---|---|
| Steady, with some cardio * | 8 / 36 / 79 | all ten leagues, then a Rematch | 7 days | 3% | 76 (all ten) |
| Steady, no watch | 8 / 20 / 52 | into Kalos, the seventh league | 17 days | 8% | 46 |
| Cardio and little else | 4 / 11 / 28 | into Hoenn, the fourth | 34 days | 12% | 17 |
| Light weeks | 5 / 8 / 20 | into Hoenn | 34 days | 13% | 10 |
| No watch, one pillar every third day | 0 / 5 / 8 | nearly through Kanto | 71 days | 24% | 7 |

\* Both steady figures are from the player as it was just before it learned to train when stuck. It never was stuck.

- **Late leaders are reachable, and not through losses.** The steady life beats every leader of all ten leagues with losses paying nothing. The two slower lives lean on losses more: without them they are still moving at day 180, but a good way behind.
- **A balanced team matters more than one strong one.** Against Morty (53), Venusaur 60, Snorlax 54 and a Wigglytuff at 50 win 0 of 60, because nobody can hurt a Ghost properly; with a Houndoom at 40 they win 80%. The cardio life stood there for 73 days until its player stopped spending its one trip a day on raids and halls and trained somebody suitable; then it went through.
- First and last leader of all ten leagues against three balanced teams, one built round each starter: every champion can be beaten. The hardest are Drake, Lance and Geeta. At Geeta (100, where nobody can be stronger) two of the three teams win 8 to 10%, and Charizard with Lapras and Gengar 93%.
- **Next to nothing from life is slow.** A life with no watch and one pillar every third day has about one trip in three days, and is still finishing Kanto at day 180.
- No life broke a rule: nothing below zero, paid twice, lost or rewritten.

### The two-graduates rule: yes, it stranded people

Only the partner can be fully trained, one at a time, so the third region needed four in turn, whatever the team could do. The same lives with it stood before a closed door for 74 days (steady), 80 (no watch), 29 (cardio) and 17 (light), and all four were still waiting on day 180. The steady one had a Pokemon at 100 and could not challenge a leader at 69.

**Now a champion beaten opens the next region.** The leaders behind the door are the gate: they stand at levels only a trained team can beat. It holds only for a champion beaten in a fight made from now on. Every earlier history keeps the old rule, `core/legacy` is untouched, being fully trained still counts as before, and nothing that is open closes (tested both ways). Somebody already waiting at a door from before still needs the two.

### Google Health, all the way to the game

`lifeos/server/healthpath.test.ts` runs the real sync against a made-up Google and a made-up ledger, and compares what Life OS and the Pokedex each make of it. `tools/health-game.test.mjs` checks what a reading then does in the game. **Six faults found, all fixed:**

| Fault | What it did |
|---|---|
| Life OS told two rows apart by everything but their day | when yesterday and today said the same thing in one sync, it dropped one; the Pokedex kept both |
| Life OS ignored rows that held only a walk or a corrected session | the training strip kept the old session |
| Water or a meal deleted in Google Health stayed for ever | now gone after two looks six hours apart, as cardio already was |
| Two syncs at once: a slow, older answer could be written last | steps or water went backwards |
| A corrected night kept stages from the old one, and could go out without its score | without a score both apps take a bedtime for one typed by hand, and tick that evening |
| An error page sent as a success counted as an empty day | true of everything but cardio; now nothing is changed by it |

These already held and are now tested: late readings count on their own day, once; corrections move only what they correct; no reading is never a zero; one run seen by three devices is one run; Strong's own workouts do not come back as cardio; steps never become cardio; a night or run abroad belongs to the date where it happened; what was eaten never leaves Google.

### Open questions

1. **Ordinary trainers and legend lairs still pay half for any loss**, or for leaving after two turns: a Lv 1 sent to a Lv 50 trainer loses for about 168 XP. Their records are made in `src/world/outing.ts`, which is yours, so I could not mark new ones apart from old. It needs one field on the record; the rule itself is ready.
2. **Words on screens that are no longer quite true**, for you: `Gym.tsx:64`, `Dex.tsx:61` and three places in `App.tsx` say a region needs fully trained Pokemon. In a begun journey that now holds only for somebody already waiting. "They learned from it" after a loss can now mean nothing at all.
3. **Is the end too near for a good week?** The steady life beats all ten leagues in about 175 days, and its best is at Lv 100 from about day 145.
4. **Charmander's first badge** can take six tries.
5. **No watch means fewer trips**, since steps are worth up to two a day: 52 badges in half a year against 79. That still seems a fair game to me; say if it should be closer.
6. **A berry already picked goes back** if that day's water log is later deleted. That was the rule before, but deletions never used to arrive.
7. A gym fight left half-way on a phone when this update arrives starts again. No trip is lost.

### Checked

- 741 tests pass: Pokedex 559, Life OS 135, Arbor 30, Strong 12, Woodshed 5. Both apps typecheck. No browser was run: no screen changed, and the preview shares its cache.
- Every line that was changed before I began is still there, apart from my own gym lines that this round rewrites. Nothing is staged and `VITE_JOURNEY` is set nowhere.
- Not tested: real Google data (what a real deletion looks like has still never been seen), a real phone, or whether the pace feels right.

## The round before: leaders who never change

*(Point 3 under "What to know" is settled above, and so is point 5.)*

You train, come back, and beat the same three. The guard is gone from the journey: no weakening by losses, work or idle days, and no scaling with your best. Before the journey everything is as it was, to the letter.

**Tested** (`core/gym.test.ts`): the same team and levels after two losses, a fortnight of full days, nine idle days, and for a strong or weak player; a record cannot make them weaker or stronger; a fight from the older rule is replayed and paid at its own levels, and the same leader is not won twice by one rule and the other; only a win advances.

### Does training help?

Chance of winning for a plain player, five different teams, all leaders of the league, by how far your best stands from theirs. The full table is `node tools/gym-odds.mjs <league>`. With a well-matched team most leaders can be beaten at equal level; with an ill-matched one, six to ten levels more.

| Leader | 6 under | level | 3 over | 6 over | 10 over |
|---|---|---|---|---|---|
| Brock, Lv 10 | 3% | 61% | 80% | 95% | 100% |
| Misty, 13 | 0% | 29% | 98% | 100% | 100% |
| Sabrina, 24 | 0% | 3% | 17% | 53% | 86% |
| Blaine, 28 | 0% | 1% | 24% | 44% | 79% |
| Giovanni, 33 | 13% | 69% | 80% | 81% | 91% |

Late teams built round each starter, average over a whole league at 4 under, level and 6 over: Paldea 40/46/55% with Bulbasaur, 40/49/63% with Charmander, 24/41/53% with Squirtle. It rises with level for every starter in every league.

### When badges come

24 made-up lives, 16 days: **Bulbasaur and Squirtle win the first on day 2 or 3, at the first try. Charmander, who is weak to Rock, loses one to four times and wins on day 4 to 8.** The second badge comes on day 3 to 9.

### The first catch

Over 80 meadow trips at level 1, wearing it down before throwing:

| | Was | Now | Throwing at once, now |
|---|---|---|---|
| Bulbasaur | 11% | 65% | 46% |
| Charmander | 36% | 82% | 53% |
| Squirtle | 1% | 51% | 45% |

Never sure, and weakening is now the better way for all three. The first three trips are the same for everybody: the second and third are catches for a patient player with any starter. A record from before is fought as it was.

### Ninety days again, with everything in it

The made-up player now also shops, gives things to hold, feeds, sets shards, forges, and visits all seven halls. Each purchase, shard and forging is checked before and after. **No rule was broken in any life.** Sixty days for the full one.

| Life | Badges (before) | First badge | Most tries at one leader (before) | Shopping, forging, halls |
|---|---|---|---|---|
| Light weeks | 8 (6) | day 6 | 15 (25) | 4 bought, 3 halls |
| Walks, no pillar | 8 (7) | day 12 | 9 (14) | 5 bought, 3 halls |
| Cardio | 12 (6) | day 5 | 10 (11) | 4 bought, 4 halls |
| Steady, ill twice | 20 (8) | day 3 | 6 (9) | 8 bought, 1 stone forged, 6 halls |
| Two spells in the old game | 20 (8) | day 6 | 7 (22) | 8 bought, 2 stones, 4 halls |
| Every pillar, 60 days | 36 | day 2 | 3 | 9 bought, 1 stone, all 7 halls |
| No watch | 5 (5) | day 28 | 13 (7) | 1 bought |

**Found and fixed by it:** winning a hall handed over an item there is only one of even to somebody who had it. It is now paid as its price in gems (`core/fold.ts`).

### What to know

1. **A strong old game walks through its next leaders.** Levels no longer follow you, so a trainer at 50 standing before a leader at 24 wins easily until the road catches up, about level 47. What the old game had worn off a leader's HP is not carried over either.
2. **Two small choices of mine.** Rush had nothing left to hit, so it trains your team. Fully trained Pokemon stopped learning at 50 (30 for those who never evolve), which would have been a wall, so they go on, at half pace from fights.
3. **Losing on purpose teaches.** A level 1 Pokemon sent against leaders at 50 comes home at 6. It was so before; leaders far above you make it plainer.
4. **The mark of the leader's type on a Life OS pillar tile** is gone once the journey has begun: no kind of work hits a leader harder now.
5. **Kanto lasts** still holds for light lives: the second region needs two fully trained.

### Checked

- 723 tests pass: Pokedex 551, Life OS 125, Arbor 30, Strong 12, Woodshed 5. Both apps typecheck.
- Browser runs on made-up data, all passing: gym-room (now with a loss: the same levels waiting, the words, 375 and 320 wide), adventure-room, threshold-room, battle-resume, forge-room, arena-room, halls-room, town-room, and switch-room with Life OS. Run them one at a time: several at once fight over one Vite cache and time out.
- Not tested: a real phone, sound, real data, real Google cardio, or whether the pace feels right to a person.

# The round before: ninety days, and the edges

*(Its gym figures are from the guard rule and no longer hold. Points 1 and 2 under "For you to decide" are settled above, and both patches are in.)*

| What | Commits |
|---|---|
| A fuller made-up player, a 90-day audit of seven lives, and a shorter one in the tests | pokedex `30217f5` and the one after |
| A town asks only for a type that lives where you can already go | pokedex `30217f5`, lifeos `9f8cfe5` |
| Half an update no longer costs the offline start | arbor, strong, woodshed, lifeos |
| Browser runs across the switch, and with the servers gone | arbor `tools/switch-room.mjs`, `tools/offline-room.mjs` |

### The audit (`node tools/long-audit.mjs <life>`)

630 days, each checked for: trips in the morning, less those made, equal to those left; nothing below zero; no reward waiting twice or coming back once collected; nobody lost and no XP lost; no badge or open place lost; every day counted once; and nothing already told being rewritten. **None of it happened.** For four of the lives, over 30 days, every action sent a second time from another phone changed nothing, and neither did shuffling the order in which rows arrive.

| Life, 90 days | Trips | Days without one | First badge | Badges | With you |
|---|---|---|---|---|---|
| Light weeks | 141 | 25 | day 9 | 6 | 20 |
| Walks and small habits, no pillar ever | 132 | 25 | day 8 | 7 | 16 |
| Cardio and little else | 141 | 0 | day 8 | 6 | 13 |
| Steady, ill for 12 days and then 20 | 192 | 41 | day 6 | 8 | 41 |
| Steady, two spells back in the old game, one begun ill (69 days in the new) | 197 | 13 | day 6 | 8 | 42 |
| Every pillar every day | 672 | 0 | day 2 | 38 | 140 |
| No watch, a pillar every third day | 38 | 60 | day 28 | 5 | 5 |

- **No soft lock found.** All seven had the village on day 1, the gym on day 2 and the nursery on day 3, and all seven won at least one more badge after day 60. It can still be slow: the light life won none between day 45 and day 75.
- **It depends on the player having some sense.** One who always sends the same three is stopped for months: it lost to Agatha 69 times, when 268 of 1,092 possible teams beat her. One who waits for a good chance before throwing a ball catches nothing with Squirtle for 12 days (point 1 below).
- **A correction.** Last round's 24 first-badge lives, and the first run of this audit, began on October dates, before several of today's rules. Measured again from 28 December, the answer is the same: day 3 to 9, in one or two tries.

### Life OS through the switch

Begun in the real Pokedex, looked at in the real Life OS on one made-up cloud, at 375 and 320 wide. The evening before is the old game's. The next morning the same phone shows Squirtle at level 1 with three trips; one habit ticked there takes it to level 4 in both apps. A phone that heard of the choice opens the new game even offline; one that had not shows the old game and catches up. Going back shows Persian at level 47, as it was left.

### Arbor with no servers

The real build and its own worker. After one visit it starts cold with the servers gone, in its own type. Life OS's link opens the lesson, which can be finished, is still done after another cold start, and is sent once when the line is back. With a signal that answers nothing it starts in 2.7 seconds.

### For you to decide

1. **The first catch.** Alone at level 1, throwing from the second turn catches 31 to 45% of the time with any starter. Fighting it down first, as anybody would, gives 38% with Charmander, 6% with Bulbasaur and 0% with Squirtle, who has 13 HP against 36. I left the starters and first week as you asked. One line of advice on day one, or a gentler first foe, would settle it.
2. **Leaders follow your strongest.** One Pokemon at 50 and the rest at 38 meets leaders at 50. The light life needed 25 tries at one of them.
3. **Kanto lasts.** Only the full life left the first region in 90 days: the next needs two fully trained, and most lives had one or none.
4. **On a phone's very first visit** Life OS shows "Charmander Lv 1" for a moment, until the ledger arrives. It did so before adventures too, but it is a stranger sight for somebody who chose Squirtle. It is a screen change, so I left it.

### Checked

- 716 tests pass and one is a known open item: Pokedex 544, Life OS 125, Arbor 30, Strong 12, Woodshed 5.
- Browser runs, all passing: switch-room, offline-room (all five apps, the Pokedex with the patched worker), lesson-room, life-room, town-room.
- Not simulated over 90 days: forging, the Frontier beyond the Tower, buying, and held items. Each has its own tests.

# The round before that: a new adventure

## Built this round

| What | Commits |
|---|---|
| A new adventure beside the old game, in the game, Life OS and its snapshot | pokedex `60e2082`, lifeos `aa2a438` |
| Beginning one, looking at the old one, going back, closed places, the preview | pokedex `1a03c38` |
| Odds with Mega Evolution, and when the first badges come | pokedex `f382192` |
| Ten leaders' challenges | pokedex `cad5fba`, lifeos `0acd0a1` |
| Strong: a lift and the whole over months, and a lighter way back after three weeks away | strong `ff3c201` |

## What the tests show

- **Nothing leaks in.** After five months of play, day one has one Pokemon and nothing else. Ten days played after that past are the same game, to the last number, as ten days with no past at all.
- **Nothing leaks out.** After 14 full days of the new game the old one folds exactly as on the evening it was left. An app from before adventures, reading the same rows, sees its own game unchanged.
- **The apps agree.** Life OS's strip, its snapshot and the Pokedex were compared on the evening before, the first and sixth day, and the day after going back. Same adventure, same numbers.
- **Two phones.** Double taps, a choice made offline and sent after, the same choice sent twice, a change of mind the same evening, and rows arriving in any order.
- **Rest.** Ten empty days in a row take nothing.
- **Pace.** Light, steady and full weeks all bring the village on day one, the gym by day three, at least four openings and a badge within two weeks. Over 24 made-up lives (8 for each starter) the first badge came on day 3 to 9, in one or two tries. The lightest week tried got it on day 13.
- 709 tests pass: Pokedex 537, Life OS 125, Strong 12, Arbor 30, Woodshed 5.
- Browser runs, all passing: adventure-room (both parts, new), threshold, town, gym, journey, battle-resume, homes, arena, forge, kit, quest, raid, mega 2, halls (Pike). They ran with your uncommitted art in place.
- `a11y-world.mjs`: nothing found on the eight new screens at the four sizes. The older screens were not run again, since their styles are being changed.
- Strong's "Use 27.5 kg" button was pressed in a live workout, which was not checked before.

## Difficulty with Mega Evolution (80 runs each, a player who never switches)

| Hall, strong team | Silver, no Mega | Silver, Mega | Gold, no Mega | Gold, Mega |
|---|---|---|---|---|
| Dome | 26% | 33% | 18% | 24% |
| Arena | 40% | 53% | 24% | 40% |
| Pike | 40% | 56% | 34% | 50% |
| Pyramid | 18% | 33% | 15% | 28% |

- A stone is worth 6 to 16 points and gold stays harder than silver, so I changed no hall. Each figure can be 11 points off either way. The Palace allows no Mega: 40% and 23%, measured the round before.
- Keeping the Mega for the right moment instead of using it at once made no clear difference to this player.
- Challenges: a team that suits the leader wins 40 to 100%, a careless one that still fits the rule 0 to 40% (`node tools/trial-odds.mjs`). Brock, Misty and Giovanni fall almost every time to the right answer.

## Decisions, as they were settled

One adventure a day, switches the next morning, three starters and the present first week stay for now. Closed towns on the map, the words after a lost challenge, credit for trips and the search for a challenge team are fixed by you, uncommitted.

## Before any release

- Needs Rishab's word. Fought gyms were approved for the local playtest only.
- **All five apps go together.** An old cached Life OS knows only Arbor's full published list and would un-tick Arbor after a short lesson.
- Then set `VITE_JOURNEY=1` on the Pokédex build.
- A phone still on an old app while a new adventure is played goes on showing the old game. What is done there on those days counts in neither.
- A device on the old cached app after the journey opens will show leaders falling to work alone until it updates. Nothing it shows is stored.

## Not verified

- Any real phone (including speed), sound, or a screen reader.
- The real game's history under these rules, a live Google exercise reading, or a real deleted session.
- How a new adventure feels, and whether a real player finds each place without being told. The 90 days are a made-up player's.
- The classic screens' own `npm run shots` and `npm run a11y`.

## Remaining

- Yours: committing the mixed set above, §42 the illustrated Level Road, §86 the trainer's room.
- §89 Obsidian: not authorized.

# The round before, for reference

## The round before: what was built

| Plan | What | Commits |
|---|---|---|
| §87 Arbor | Ten goals with curricula; one next lesson built from evidence, time and place; eight mastery states, records, steps back, light days, a gentler lesson after 14 days away. Unrelated skills keep their own page and history | arbor `d3464bb`, `ea672ae` |
| §87 Strong | "Use X kg" when a lift stalls, on Home and in the workout. Skills that are exercises in the running workout are not asked for twice. One record rule shared with the game, from the journey's first day only | strong `6b2d81f`; pokedex `2e423d7` |
| §87 Woodshed | Milestones from the logs; one tap back to the item and tempo you left | woodshed `e99e4ed` |
| §88 Life OS | Today's list first; Arbor's row opens the lesson (the five-exercise drawer is gone); a weekly review with one aim; "N to send" and "Offline" said out loud | lifeos `b6a5c66`, `efa18d2` |
| §83, §85 Battles | Mega Evolution chosen mid-fight; every Gigantamax form does its own thing; a raid's last turn is saved before it plays | `b631cc2` |
| §85 Frontier | An island with seven halls. New: Arena, Palace, Pike, Pyramid. Silver, gold, own Brain, own prize, resume from the map | `75c7be9` |
| §84, §86 World | Three painted towns, favours, a morning report, practice milestones in the journal and on the shelf | `0503135` |
| Your 375px notes | Beds are named and each grows its own plant; "one berry" said; the Bag count explained; a partner and a plain hint on dry days; picnic search by name, kind or type with no limit; "Set out" on one line; "All 37 met" in the header | `23a0bbc`, `0503135` |
| §90 | Player histories and random-action tests; two faults they led to, below | `2dd44ca` |

## The round before: faults found and fixed

- **Two phones could disagree.** Actions sent up together share one server time. A phone already open ordered them by random id, a fresh one by time. Both now use the fresh order, so stored history is unchanged (`core/order.ts`).
- **I had slowed the game.** Looking for a night visitor scanned every species each morning: 170 ms became 310 ms. Now about 165 ms again. A 1,040-day game takes 0.9 s here instead of 1.8 s, and battles replay five times faster.

## §93, the ways this fails

| Failure | Now |
|---|---|
| Home, Party or a Pokémon's page is the old one restyled | No: rebuilt in earlier rounds, looked at again |
| Moves are only number modifiers | No: blocking, openings, Mega timing, judges, tempers and routes change what you do |
| Every system kept | Partly true. The drawer, eight map pins and three banners went. Tracks, Symbols, the Lab and the week's quest all stay |
| Ten new currencies | No new ones. The Pyramid's pot is paid in coins |
| Real activity only makes numbers | No: trips, second winds, edges, favours and the night |
| Nobody can tell how to get a Mega Stone | The Forge and the rules say it; no new player has tried |
| Coming back means penalties | No: tested over 30 empty days, nothing earned is lost |
| Logging one thing in two apps | No: a Strong pull-up counts in Arbor, a finished lesson ticks Life OS |
| Achievements lost among notifications | Kept in the journal, shelf and weekly review |
| Existing progress lost | No: frozen histories and cutover tests |
| Slower or less reliable | Same speed as before this round here; **not measured on a phone** |
