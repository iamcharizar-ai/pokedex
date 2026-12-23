# The story in the Pokedex

Same game: a web app, played by tapping. The story is laid over it. Built 2026-12-23. In an adventure begun from nothing only; the first save is as it was.

## How it is made

| What | Where |
| --- | --- |
| Rules: one row a scene, `{what:'story', item:<scene>, to:<answers>}`; who you stay with, `{what:'starter', item}`; what a scene gives | `core/story.ts` (copied to Life OS by `npm run core`) |
| The words | `src/story/scenes/`: `opening.ts`, `leaders.ts`, `valley.ts`, `love.ts` |
| Who there is, and their pictures | `src/story/cast.ts`, `figure.ts` |
| When a scene can be had, two visits a day | `src/story/index.ts`, `kinds.ts` |
| The player; people at the camp, in towns, on the map; looking about; the list | `Talk.tsx`, `Guests.tsx`, `looks.ts` |
| Walking by road, and flying | `first.ts`, `Road.tsx` |
| The tin stall | `Stall.tsx`, `tins.ts` |
| Painted scenes | `public/scenes/`, made by `tools/paint/*.py` |
| The computer's layout | `src/world/wide.css` |

Checks: `core/story.test.ts`, `tools/story.test.ts`, `node tools/story-room.mjs`. How it unfolds day by day: `node tools/story-pace.mjs steady 30`. Every screen at a computer's size: `node tools/wide-look.mjs <folder>`.

## What there is

- **Oak's morning**: the storm, one of three to stay with, the lamp. It comes before anything else and is asked once.
- **Eight leaders**: each says why they stand there the first time you come; each has something for you after the badge, back at an earlier place.
- **The valley**: the lamps, the Hushed, Odalys and Nell, the old postbird, the thirteenth lamp.
- **Six women, all grown up and all original**: the twins Roz and Wyn (one story, one choice), Isa, Sable, Dal, Juno. One yes at a time; a friendship that is as long the other way. After the door shuts the scene goes outside.
- **Travel**: you walk by roads you have found, through what lies between, for nothing. Fennimore flies you once his letter is delivered, between places where you have made three trips.
- **Looking about**: three things in every place, some different by night or after something has happened.

At an ordinary pace it is about a month (58 scenes on a simulated steady life).

## Lines kept

- No nudity and no sex, in pictures or words. Romance only with grown, original people; never with a leader or anybody from the official games.
- New places are painted here; no official map or backdrop is copied.
- The supplied pictures of Roz, Wyn, Isa, Sable and Dal are not in this public repo or on the site. `node tools/pictures.mjs` puts them in one file, opened once on each device from the story's list. Dal's picture is by Ari_ori.
- A leader's team and level never change. A gift is worth about a day's finds.

## Not built

- The Elite Four and Champion have no scenes of their own; other regions have none either.
- Side stories for Koga, Sabrina and Surge beyond one scene after the badge.
- One mini game (the stall). A picture of Juno drawn for her: she has a stock one.
