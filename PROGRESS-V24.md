# Version 24 progress, for Astra's review

Local only, branch `v24-journey` in `pokedex` and `lifeos`, 22 Dec 2026. Nothing here was pushed, merged or deployed, no real ledger row was written, and every test uses made-up data.
The rules themselves are in `RULES-V24.md`. `src/world/Battle.tsx` and `tools/battle-resume.mjs` are yours: not edited, not committed.

## Milestones

| | What | Pokédex | Life OS |
|---|---|---|---|
| 1 | Endurance: Google Health cardio through Life OS to a second wind (§4–9, 49–51, 65–72, 80) | `a3bf4af` | `6dd2a97`, `e20ebdc` |
| 2 | Camp, party, profile and navigation polish | `a3bf4af` | |
| 3 | Forge as a workshop: facets that stay, a final ritual, replay (§31–33, 83) | `2506235` | `77346c3` |
| 4 | Gyms won in battle, eight lessons, 122 leader teams, Megas in battle (§35, part of 84) | `cd02bbd` | `0119854` |
| 5 | Battle Tower and Battle Factory (§36, part of 85) | `4d805b4` | `3c3a953` |

## Checked

- Unit tests: 292 core, 126 tools, 102 Life OS, all passing. `tsc -b` clean in both, both production builds complete. Days before version 24 still replay exactly as the frozen rules do.
- In a real browser with a made-up ledger: `tools/forge-room.mjs`, `gym-room.mjs`, `arena-room.mjs` (app closed half way, double taps, two devices, one of them offline), `journey.mjs` (Back, reload, reduced motion, second wind), and your `battle-resume.mjs`.
- Screenshots looked at from 320×568 to 430×932 for camp, party, profile, trail, Forge, gym, Tower and Factory; reduced motion for the Forge.
- `node tools/a11y-world.mjs` (needs the fixture server): the new rooms are clean. What it still lists is in the older Bag, Dex, Garden and Symbols panels, plus a 4px overflow on the map at 375 wide.

## Please look at

1. **Forge**: does a shard landing, and the final ritual, feel like the Bats evolution reference? I can only judge stills. Sound was not listened to.
2. **Gyms now need a fight.** Work alone no longer wins a badge. That is a change in what a day's pillars do, so Rishab should agree to it before release. Work past an empty guard carries over, up to half the next leader.
3. **Difficulty** was set with a simple simulated player (`gym-odds.mjs`, `arena-odds.mjs`), never a person.
4. **Battle.tsx, yours**: after a Tower or Factory fight its button says "Back to camp" but returns to the run; and it could show a gym's rule (`setup.rule`) and use `campStands(game, trip)` before committing a camp fight.
5. **Cardio judgement calls**: field and court sports count as cardio, circuits and HIIT count as neither; 15 minutes a day, three a week, two banked.

## Before any release

- **Set `V24_START` (`core/trips.ts`) to the release day.** It is 22 Dec 2026. The live app still beats leaders by work alone, so a badge won there after that date would be taken back when these rules replay the same days.
- Release Pokédex and Life OS together: they share the core.

## Not verified

- A live Google exercise reading: its real shape, how a deleted session shows up, and paging have only been tested against the documentation and made-up responses. The webhook is not subscribed to `exercise`.
- Corrections to a session more than a week old need `npm run health -- --days 30`.
- Nothing has been tried on a real phone.
- `npm run shots` and the old `npm run a11y` open the classic screens; they were not run.
- `lifeos/server/ai-snapshot.ts` has four type errors when checked on its own (rows with an empty payload). They are older than this work, and `tsc -b` does not cover `server/`.
- The old altar (`src/screens/Forge.tsx`, `screens/forge/Stage.tsx`) is still used by `?classic`.

## Remaining

- **§82** team presets, collection filters, evolutionary families, research; held items on the new profile.
- **§83** a staged evolution ceremony; choosing when to Mega Evolve inside a battle (today a Mega goes in as one).
- **§84** towns, side quests, legendary quests, region completion.
- **§85** raids, Dynamax and Gigantamax in battle, the Arena, Palace, Dome, Pike and Pyramid, and a Frontier map.
- **§86** nursery scene, egg stages and hatching, garden and picnic scenes, overnight finds, journal, keepsakes. Their rooms still hold the old panels, as do the Den, Lab, Mart and trainer card.
- **§87** Strong, Arbor and Woodshed. **§88** Life OS: simpler partner strip, deep links, sync status. Neither started.
