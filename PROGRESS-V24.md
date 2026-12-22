# Version 24 progress, for Astra's review

Local only, 22 Dec 2026: branch `v24-journey` in `pokedex`, `lifeos` and now `strong`. In this round nothing was pushed, merged or deployed, no real ledger row was read or written, and every test uses made-up data.
The rules are in `RULES-V24.md`. Yours, not edited and not committed: `src/world/Battle.tsx`, your resume hunk in `src/world/Shell.tsx`, `tools/arena-room.mjs`, `tools/battle-resume.mjs`, and the preview change in `strong/src/screens/Home.tsx`.

## What your review asked for

| Asked | Done | Where |
|---|---|---|
| Gym activation without a retroactive date | The journey opens by one row in the ledger, the morning after the server takes it. No date is left in the code. Badges, progress and payouts carry over. Tested in both apps with mixed histories and day boundaries | `181b419`, Life OS `f51bf93` |
| Snapshot type errors | Fixed, and `server/` is now under the typecheck | Life OS `f51bf93` |
| Missing Google readings | A failed page or a missing reading changes nothing. A session is removed only after two complete reads without it | Life OS `f51bf93`, `d9ce74c` |
| Accessibility, map overflow | Nothing left on the audit | `181b419`, `5b89493`, `b0c1831` |
| Rudy's letter R | The whole Orange crew has portraits; anyone still without one gets a drawn figure. A test fails if a letter comes back | `181b419` |
| Forge shard | It opens into the missing section, waits by the gap, and locks home. Checked frame by frame, including reduced motion | `f6e793a` |

## Built since

- `956bb52` Bag, Dex, named teams, things to hold, care, the evolution ceremony.
- `6cd0762` Legend searches with signs and lairs, marks for each place.
- `3fc7bec` Raids with walls, a storm and Dynamax. Also a real bug: reloading a fight opened from a link made Back leave the app.
- `28381f8` The Battle Dome.
- `228cbfa` Nursery with egg stages and a hatching ceremony, berry garden with six plant stages, picnic.
- `0be3941` Trainer's room: shelf of keepsakes, journal with filters, search and replays, badges, goals, rules.
- `5b89493` Mart, Lab, Today and Symbols rebuilt. No old panel is left on a begun journey.
- Strong `cd1b83b`: one record for each lift (one good set used to count as up to three), assistance counted the right way round, and advice when a lift has not improved in four sessions.
- Life OS `eae723e`: once the journey has begun, the partner strip shows one next step that links to the right screen.
- Arbor: catalogue audit run (347 skills, no faults). Nothing changed. Woodshed: read, nothing changed.

## Checked on the final code

- Pokédex 461 tests, Life OS 114, Strong 7, all passing. All three build.
- Eleven frozen histories fold exactly as the live version folds them.
- Ten browser runs pass: threshold, forge, gym, kit, quest, raid, homes, journey, and your arena and battle-resume. They cover double taps, reloads midway and second devices.
- `node tools/a11y-world.mjs`: no small, unnamed or too-wide controls at 320, 375 and 430 wide.
- Screenshots looked at for each new screen at 375x812 and 320x568. Hatching, evolution and the Forge as frames.

## Please look at

1. **Feel**: Forge, evolution and hatching were judged from frames. Sound was never heard.
2. **Difficulty** comes from a simulated player, never a person. It wins raid star one 66 to 81% of the time, star two about half, star three 16 to 34%, and needs about two tries for a legend in its lair. The Dome's odds were not measured.
3. **Battle.tsx, yours**: after a Tower, Factory or Dome fight its button says "Back to camp" but returns to the run.
4. **Strong and the Pokédex count records differently now.** The Pokédex keeps its own older rule so that past days replay the same.
5. **Cardio judgement calls**: field and court sports count, circuits and HIIT do not; 15 minutes a day, three a week, two banked.

## Before any release

- Needs Rishab's word. Gyms that must be fought were approved for the local playtest only.
- Release Pokédex and Life OS together: they share the core.
- Then set `VITE_JOURNEY=1` on the Pokédex build. Without it nobody is offered the journey and the old game goes on.
- **Mixed versions**: a device still running the old cached app after the journey opens will show leaders falling to work alone until it updates. Nothing it shows is stored, but it will look wrong.

## Not verified

- A live Google exercise reading, a real deleted session, and paging against the real service. The webhook is not subscribed to `exercise`.
- Corrections to a session more than a week old need `npm run health -- --days 30`.
- The real game's history under this round's rules, and any real phone.
- The classic screens' own `npm run shots` and `npm run a11y`.

## Remaining

- **§83** choosing when to Mega Evolve inside a battle (needs `Battle.tsx`).
- **§84** towns as scenes, side quests beyond the place marks.
- **§85** Battle Arena, Palace, Pike and Pyramid. The Arena needs a turn counter on the battle screen.
- **§86** a morning report of overnight finds.
- **§87** Arbor: fuller mastery states, curricula by goal, lessons of any length. Woodshed: milestone events and resuming where you stopped. Strong: progression models beyond the present one, and tying a movement logged in both apps together.
- **§88** Life OS: weekly review, daily hierarchy, offline tests.
