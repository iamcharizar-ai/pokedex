// The new adventure on made-up data, to be played:  npm run fresh
// The cloud is switched off whatever .env.local says, so no real game is read or written. Ctrl+C stops it.
import { createServer } from 'vite'

Object.assign(process.env, { VITE_SUPABASE_DISABLE: '1', VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' })
const at = process.argv.indexOf('--port'), port = at > 0 ? Number(process.argv[at + 1]) : 5196
const s = await createServer({ server: { port, strictPort: at > 0, host: process.argv.includes('--phone') }, logLevel: 'error' })
await s.listen()
const url = (s.resolvedUrls.network[0] ?? s.resolvedUrls.local[0]).replace(/\/$/, '')
console.log(`Day one:             ${url}/?fixture=fresh
The evening before:  ${url}/?fixture=fresh&day=0     (Camp, your face, Goals, Adventures)
Another starter:     ${url}/?fixture=fresh&starter=squirtle     (or bulbasaur)
What you do is kept in that tab for the days after it. The yellow label has "Next day" and a way to start over.
On a phone on the same Wi-Fi: npm run fresh -- --phone`)
