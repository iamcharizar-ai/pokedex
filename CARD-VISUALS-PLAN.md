# Card visuals: bringing the card lab into the game

Written 1 Dec 2026.

## Status, 1 Dec 2026

| Phase | State |
|---|---|
| 0. Prototype | Built, at `?kit` on the live app: both looks, with a frame-rate readout. **Smooth** is the one in the game; the pixel grid stays there to compare |
| 1. Engine and hero card | Built: `src/fx/` (rule in `finish.ts`, drawing in `holo.ts`) |
| 3. Party | Built, by the table in section 3 |
| 2. Reveals | Built (`src/fx/Burst.tsx`): the news window (a Pokemon by its rarity; other big or rare news in gold or prism) and the egg hatch, with rarity tags. Chests as before |
| 4. Buttons and rewards | Built (`screens/lively.css`): springy press and a crossing light on primary buttons, a shine on Collect and on the road's current stop, a burst where a reward is taken |
| 5. Quieten | Not started |

Not yet measured: how it runs on a real phone. Checked only on a desktop and in a headless browser.

**Target:** `fortnite-ui-study/card-lab/index.html`, a card drawn by a small WebGL shader. It was written from scratch with an original creature, so its code can be reused here. The Epic images beside it are for study and stay out of the game.

## 1. What makes the lab look good

| Ingredient | What it does |
|---|---|
| Flowing colour | The card's background is alive even when nobody touches it |
| Light bands and sparkles | Texture, so it reads as a material and not a flat gradient |
| Rim and halo | The card is lit, and lifts off the page |
| Glare, tilt, entry sweep | It answers your pointer |
| The creature hops when the card is hot | The thing on the card answers too |
| Springy press and a shine on the big button | Pressing feels like something |
| **Calm surroundings** | One card shimmers; the rest of the panel is quiet. This is half the effect |

## 2. Where the game stands

From screenshots of the `boss` fixture at phone width:

- **Cards already have the right anatomy** (frame, art field, sprite, level banner, pill). Only the art field is plain: one radial gradient in the type colour (`screens/moncard.css`, `.mc-art`).
- **Little answers a touch:** cards lift 3px. Only `elite` and `mega` frames move.
- **Gold is everywhere.** In the Mart every ware shown has a gold frame, so gold stops meaning anything. A new finish would drown the same way.
- The app already runs WebGL (`screens/forge/glow.ts`), so this is not a new kind of code here.

## 3. The rule: a finish means something

The layout, card shape, font and pixel sprites stay. What changes is the material, and only where it says something.

| Pokemon | Art field |
|---|---|
| Common | As now |
| Uncommon | Slow flowing colour |
| Rare | Flow and light bands |
| Legendary | Flow, bands, sparkles, rim |
| Shiny (any rarity) | Adds sparkles |
| Mega today | Prismatic rim |
| Partner | Gold rim, as now, with the lab's halo |

Colours come from the Pokemon's type (`--tc`): each type gets four stops, like the lab's palettes.

## 4. Where it goes, in order of payoff

| # | Place | What it gets | Why here |
|---|---|---|---|
| 1 | The big card on a Pokemon's page (`size="hero"`) | Everything: all layers, glare under your finger, tilt, sweep on open | One card, large, opened on purpose |
| 2 | Reveals: catch, hatch, evolution, badge (`KReveal`, `Reveal.tsx`) | Holo burst and sweep behind the object | The rare moments deserve the most |
| 3 | The six party cards | Idle finish by the table above. No tilt: a press and drag already moves the card | Seen daily |
| 4 | Primary buttons (Collect all, Feed, Buy, Forge) | Springy press and shine sweep, CSS only | Cheap, felt everywhere |
| 5 | Level road and Collect | A sweep on the stop you are on and on a reward as it is claimed | Makes rewards feel like rewards |
| 6 | Mart, Bag | No live effects. Gold only for what you can buy **and** is special today | Calm surroundings |

**Left alone:** the Today battle scene (its own pixel world), the Pokedex grid and the Lab list (hundreds of cards: still pictures; the live finish shows when one is opened), and the Forge (its own overhaul is planned in `FORGE-OVERHAUL.md`).

## 5. How to build it

- **One renderer for the whole app** (`src/fx/holo.ts`). Browsers limit how many WebGL contexts a page may hold, so one hidden canvas draws each live card in turn and copies it into that card's own 2D canvas.
- **Behind the sprite**, as in the lab. Sprite, banner and text sit above, so glare never washes them out.
- **Phone first.** There is no hover. On the hero card a touch and a sideways drag move the glare and tilt (an upward drag still scrolls the page); untouched, the glare drifts slowly.
- **Limits:** at most 8 live cards, 30 frames a second when idle, paused off screen, in a hidden tab and under an open sheet.
- **Fallbacks:** reduced motion draws one still frame; no WebGL or a lost context keeps today's gradient. `npm run shots` already runs with reduced motion.
- **No rule or economy change**, so nothing needs a start date.

## 6. Phases

| Phase | Work | Done when |
|---|---|---|
| **0. Prototype** (decides the look) | The shader on a real `MonCard` in `?kit`, in two looks: smooth like the lab, and drawn on a coarse pixel grid to match the sprites. Six cards at once, with a frame-time readout | You have seen both on your phone, picked one, and it holds a steady frame rate there |
| **1. Engine and hero card** | `holo.ts`, type palettes, rarity on the card's data, touch glare | Opening a legendary looks as good as the lab |
| **2. Reveals** | Burst and sweep in `KReveal` | A catch and a hatch each look new |
| **3. Party** | Idle finishes by rarity | Party tab scrolls and drags as smoothly as today |
| **4. Buttons and rewards** | Press and shine, level road and Collect sweeps | One button style, used by every primary action |
| **5. Quieten** | Gold rules in the Mart and Bag | In any screenshot, the eye lands on one thing |

Each phase ships on its own. Stop after any of them and the game is whole.

## 7. Risks and unknowns

- **Phone performance is not measured.** Phase 0 measures it before anything else is built.
- **Smooth light behind pixel art may clash.** That is why Phase 0 shows both.
- **The lab's font (Bahnschrift) ships with Windows, not phones.** Keep Lilita One. The slanted tag shape can be borrowed without the font.
- **Battery:** a live card costs power. The limits in section 5 are the guard.
