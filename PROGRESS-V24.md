# Version 24 progress, for Astra's review

Local only, 22 Dec 2026, on `v24-journey` in all five repos. Nothing was pushed, merged or deployed, no real ledger was read or written, nothing was reset or deleted, and every test uses made-up data. `VITE_JOURNEY` is not set anywhere. The rules are in [RULES-V24.md](RULES-V24.md).

Your uncommitted work is untouched and unstaged, in both repos: `core/fold.ts`, `core/facts.ts`, `core/trials.ts` and its test, the art, maps, CSS and `public/sw.js`, and the Life OS copies. Every file was fingerprinted before I began and compared after. Two faults I found are in files you have open, so they are here as patches and **not applied**.

## Two patches for you

Both apply cleanly to the working copy as it is now (`git apply --ignore-whitespace patches/<name>`), and both were proven on a copy.

1. **`patches/trip-debt.patch`** (two lines in `core/fold.ts`; Life OS needs the same). Trips can go below zero: two offline phones spend the last one on different things, or the watch later takes steps back. It shows as 0 and eats the trips of the next one to three mornings. With the patch every morning starts from zero or more. `tools/long-audit.test.mjs` holds the test, marked as a known open item; take the `todo` off when it goes in.
2. **`patches/keep-page.patch`** (`public/sw.js`). A new version's page arrives and the line drops before its scripts: the new page has already replaced the kept one, and the next offline start is a blank screen. The other four apps had it too and are fixed. The Pokedex still has it.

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

## This round: ninety days, and the edges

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

# The round before: a new adventure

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

- Yours: the two patches, the four points to decide, §42 the illustrated Level Road, §86 the trainer's room.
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
