# Pokédex field guide

## Playing a week

On Today, each active discipline adds one charge, up to four. Coding and Strong count completed work. Planned Arbor and guitar practice can count partway through. Later activity strengthens the move you have already chosen. Switching moves on consecutive days adds 25% on day two and 50% from day three. A missed day ends the chain. The weekly challenge accepts nonconsecutive days.

| Move | Per charge | When to use it |
| --- | --- | --- |
| Pursuit | 6 wild HP | Before the wild Pokémon has been caught |
| Focus | 25 partner XP | Training toward an evolution |
| Rush | 60 leader HP | Before the day's leader falls |

Use all three moves between Monday and Sunday to put a rotating shard in Collect. Then open **Journey → Frontier**. One exhibition key can be earned per week across all seven facilities. Choose a facility and tap the same key twice to confirm. The first eligible choice recorded for that week wins. A correction to the underlying activities also corrects the rewards.

| Facility | Silver route | Additional Gold options |
| --- | --- | --- |
| Tower | Rainbow Wing | Old Sea Map |
| Factory | Lock Capsule | Meteorite |
| Arena | Magma Stone | Red Orb |
| Palace | Eon Ticket | Soul Dew |
| Dome | Liberty Pass | Gracidea |
| Pike | Tidal Bell | AuroraTicket and Member Card |
| Pyramid | Clear Bell | Red Chain and Jade Orb |

These are custom routes for this game. The original Gold and Champion drops still work. **Legend quests** shows the encounter behind each key, including undiscovered species. Pick a form and confirm the call in the Bag or the quest. The key reserves the next spawn. It does not guarantee a catch. Old calls without a target retain their seeded outcomes.

## Powers and collections

- **Level road → Keepsakes** shows milestones, trainer perks, streak trophies and Frontier titles. Wear one title at a time. Changing it has no effect on perks. Titles and Forge pins are preferences stored on this device.
- **Party → Forge** shows training, friendship, coins, Key Stone and recipe requirements. Comet Shards fill missing colours. The pin links back from Today. Once a Pokémon has two forged forms, you can select a preference for its next slot. The preference is a shared game action. It leaves today's lineup and the order of eligible Pokémon intact.
- **Max days** require all listed pillars, at least one effort pillar and at least three quarters of chores. Choose one extra reward in Today. The offensive move gives coins and supplies. Max Guard gives berries. The app uses a species' first type or its supported G-Max signature. Bonuses are custom rewards and do not simulate turn-by-turn combat.
- **Battle art** uses the supplied back views for the partner, with animated variants where the file budget permits. Reduced motion uses stills. Portraits in other screens stay front-facing. The import tool takes a local sprite folder and copies compatible art into public/battle-art. No connection to the desktop folder is needed to play.

## Design references

- The [Pokémon guide to marks and titles](https://www.pokemon.com/uk/pokemon-news/challenge-gengar-in-tera-raid-battles-and-search-out-ghost-types-in-mass-outbreaks) inspired the wearable keepsakes.
- [Hoenn's Battle Frontier](https://bulbapedia.bulbagarden.net/wiki/Hoenn_Battle_Frontier) informed the seven trainers and their Symbols. The [Hoenn encounter guide](https://www.serebii.net/omegarubyalphasapphire/legendary.shtml) informed the separate steps for unlocking and catching a legend.
- [Mega Evolution](https://mega.pokemon.com/en-gb/) connects the Key Stone, a Pokémon's stone and the trainer bond. The recipes, thresholds and Momentum rotation belong to this app.
- [Max Moves](https://swordshield.pokemon.com/en-us/gameplay/dynamaxing-max-moves/) and [Gigantamax](https://swordshield.pokemon.com/en-us/gameplay/gigantamax/) informed the separate paths. The [G-Max reference](https://bulbapedia.bulbagarden.net/wiki/G-Max_Move) was used to check the supported signatures.

## Checking changes

Run npm test and npm run build in Pokédex. Keep the LifeOS copy in sync with npm run core. Check /?fixture=late and /?fixture=max in development with an isolated ledger. Deploy both applications together after reviewing the balance. A release of only one app can make their progress displays disagree.

