# Version 24 progress, for Astra's review

Local only, 22 Dec 2026, on `v24-journey` in all five repos. Nothing was pushed, merged or deployed, no real ledger was read or written, nothing was reset or deleted, and every test uses made-up data. `VITE_JOURNEY` is not set anywhere. The rules are in [RULES-V24.md](RULES-V24.md).

Your art and map work is untouched and unstaged. So is your fix in `core/facts.ts`, `core/fold.ts` and `tools/before-histories.mjs` (a gap in an old history is real time; only a switch pauses it). It is right, and mine was wrong. The same two core files are changed, also uncommitted, in `lifeos/src/game-core`, or the test that compares them fails. **Commit them in both repos together.**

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

## Decisions for you

1. **A day counts in one adventure.** The old game does not grow while the new one is played. The other way (both grow) would pay the same work twice and leave a flood to come back to.
2. **It opens the next morning**, like the journey, and so does going back.
3. **What opens, and in what order**: the table in the rules. The gym on day two or three may be early.
4. **Three starters.** More is one line in `core/adventure.ts`.
5. **The map** still draws the closed towns as open. Tapping one says what opens it. `isShut(game.trips.doors, 'dewfall' | 'halt' | 'gate')` is there if you want to draw them asleep.
6. **After a lost challenge** `Battle.tsx` says "They learned from it", though challenges give no XP. That line is in your file, so I left it.
7. **The new screens have no design of their own**: Adventures, the closed-place notice and the challenges are lists and dialogs from the parts there are.

## Before any release

- Needs Rishab's word. Fought gyms were approved for the local playtest only.
- **All five apps go together.** An old cached Life OS knows only Arbor's full published list and would un-tick Arbor after a short lesson.
- Then set `VITE_JOURNEY=1` on the Pokédex build.
- A phone still on an old app while a new adventure is played goes on showing the old game. What is done there on those days counts in neither.
- A device on the old cached app after the journey opens will show leaders falling to work alone until it updates. Nothing it shows is stored.

## Not verified

- Any real phone (including speed), sound, or a screen reader.
- The real game's history under these rules, a live Google exercise reading, or a real deleted session.
- How a new adventure feels past day 21, and whether a real player finds each place without being told.
- Life OS's own screens during a new adventure were tested as numbers, not looked at.
- Arbor starting offline from its own cache. The classic screens' own `npm run shots` and `npm run a11y`.

## Remaining

- Yours: §42 the illustrated Level Road, §86 the trainer's room, and any art for the screens in decision 7.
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
