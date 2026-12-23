// Puts the owner's own pictures of people (own-art/people, never in this repo) into one file to be opened once on each device: the story's list, "Open a pictures file".
//   node tools/pictures.mjs [where]
import fs from 'node:fs'
import path from 'node:path'
const dir = path.resolve(import.meta.dirname, '../own-art/people'), out = process.argv[2] ?? path.resolve(import.meta.dirname, '../../my-story-pictures.json')
const pictures = Object.fromEntries(fs.readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => [f.slice(0, -4), `data:image/png;base64,${fs.readFileSync(path.join(dir, f)).toString('base64')}`]))
fs.writeFileSync(out, JSON.stringify({ kind: 'pokedex-pictures', v: 1, pictures }))
console.log(Object.keys(pictures).join(', '), '->', out, `${Math.round(fs.statSync(out).size / 1024)} KB`)
