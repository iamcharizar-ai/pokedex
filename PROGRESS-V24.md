# Version 24 progress, for Astra's review

Local only, 22 Dec 2026, on `v24-journey` in all five repos (`arbor` and `woodshed` have the branch now too). Nothing was pushed, merged or deployed, no real ledger was read or written, and every test uses made-up data. `VITE_JOURNEY` is not set anywhere. The rules are in [RULES-V24.md](RULES-V24.md).

Your edits are committed as you left them: `adb48ab` (Pokédex), `136b005` (Strong). I then built on `Battle.tsx` and `Shell.tsx`. The garden growth fix I found uncommitted is its own commit, `25a8d64`.

## Built this round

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

## Faults found and fixed

- **Two phones could disagree.** Actions sent up together share one server time. A phone already open ordered them by random id, a fresh one by time. Both now use the fresh order, so stored history is unchanged (`core/order.ts`).
- **I had slowed the game.** Looking for a night visitor scanned every species each morning: 170 ms became 310 ms. Now about 165 ms again. A 1,040-day game takes 0.9 s here instead of 1.8 s, and battles replay five times faster.

## Checked on the final code

- 675 tests pass: Pokédex 509, Life OS 123, Arbor 30, Strong 8, Woodshed 5. Pokédex and Life OS build.
- 1,500 random battles without a stone end identically, to the last number, on the engine from before this round and on this one. Twelve frozen histories still fold exactly as the live version folds them.
- Browser runs, all passing: arena-room, battle-resume (yours), forge, gym, halls (Pike, Pyramid, Arena), homes, journey, kit, mega (both parts), quest, raid, threshold, town. In Arbor: lesson-room and life-room. They cover double taps, closing midway, lost answers, offline and a second device.
- `node tools/a11y-world.mjs`: nothing small, unnamed, too wide or cut off on 41 screens at 320x568, 375x667, 375x812 and 430x932.
- Looked at by eye: every new screen at 375x812, most at 320x568, and the Frontier, a town and the camp at 360, 412, 768 or 1280 wide.

## Difficulty, by a simulated player (40 runs each, `node tools/hall-odds.mjs`)

| Hall | Middling team wins the run | Strong team, silver | Strong team, gold |
|---|---|---|---|
| Dome | 18% | 20% | 20% |
| Arena | 8% | 43% | 18% |
| Palace | 3% | 40% | 23% |
| Pike | 13% | 48% | 33% |
| Pyramid | 3% | 15% | 18% |

With 40 runs each figure can be off by 15 points either way, so gold being no harder in the Dome and Pyramid is not shown to be real or not. The figures are for the player that never switches: its "careful" version switches badly and does worse. Neither uses Mega Evolution. Raid stars for a level 50 team: 66 to 69%, 51 to 55%, 29 to 34%.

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

## Please look at

1. **Mega Evolution is weaker on ordinary days and stronger as a choice.** Before, a stone on the Momentum row meant a Mega for every whole battle and other days had none. Now any forged stone gives three turns, and the row's stone the whole battle.
2. The Frontier lets a Mega in for three turns. It is the largest single advantage there and the odds above do not include it.
3. Feel: the Mega change, the judges' verdict and the halls were judged from still frames.

## Before any release

- Needs Rishab's word. Fought gyms were approved for the local playtest only.
- **All five apps go together.** An old cached Life OS knows only Arbor's full published list and would un-tick Arbor after a short lesson.
- Then set `VITE_JOURNEY=1` on the Pokédex build.
- A device on the old cached app after the journey opens will show leaders falling to work alone until it updates. Nothing it shows is stored.

## Not verified

- Any real phone (including speed), sound, or a screen reader.
- A live Google exercise reading, a real deleted session, and the real game's history under these rules.
- Strong's stall button on screen during a live workout; Arbor starting offline from its own cache.
- The classic screens' own `npm run shots` and `npm run a11y`.

## Remaining

- §42 an illustrated Level Road; §86 a trainer's room to arrange keepsakes in.
- §85 advanced team-building challenges beyond the halls.
- §87 Strong: training history over longer periods, and models beyond the present progression.
- §89 Obsidian: not authorized.
