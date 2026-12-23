// Pictures of a few people that the owner supplied. They are not in this repo or on the site: a file with them is opened once on each device and kept there (tools/pictures.mjs
// makes it). And the few pixels that change on a face: a blink, a smile, colour in the cheeks. With no file opened on a device, the words and the place are enough.
export type Mood = 'calm' | 'smile' | 'blush' | 'shock' | 'shut'
type P = [number, number]
interface Face { /** how many screen pixels to one of its own, on a screen 1080 high */ k: number; skin: string; lash: string; lip: string; pink: string; /** boxes over each open eye, and the row its lashes lie on when shut */ eyes: [number, number, number, number, number][]; mouth: [number, number, number]; cheeks: P[] }
const FACES: Record<string, Face> = {
  roz: { k: 10, skin: '#ffcdc4', lash: '#2d1e0a', lip: '#b41019', pink: '#f08a86', eyes: [[8, 12, 2, 2, 13], [14, 12, 2, 2, 13]], mouth: [11, 12, 16], cheeks: [[9, 15], [10, 15], [14, 15]] },
  wyn: { k: 10, skin: '#ffcdb6', lash: '#241800', lip: '#d01e1e', pink: '#f28a78', eyes: [[11, 12, 2, 2, 13], [17, 12, 2, 2, 13]], mouth: [14, 15, 16], cheeks: [[12, 15], [13, 15], [17, 15]] },
  isa: { k: 9, skin: '#e0956f', lash: '#1d1612', lip: '#c8695a', pink: '#e2705c', eyes: [[10, 12, 4, 2, 13], [17, 12, 3, 2, 13]], mouth: [14, 15, 17], cheeks: [[11, 15], [12, 15], [17, 15], [18, 15]] },
  sable: { k: 8, skin: '#fddecb', lash: '#12101c', lip: '#d8636a', pink: '#f59a94', eyes: [[11, 26, 3, 3, 28], [17, 26, 4, 2, 27]], mouth: [15, 15, 30], cheeks: [[13, 29], [14, 29], [17, 29], [18, 29]] },
  dal: { k: 7, skin: '#fbe2da', lash: '#221c28', lip: '#c8506a', pink: '#ff9ab0', eyes: [[37, 25, 4, 4, 27], [44, 24, 6, 3, 25]], mouth: [43, 45, 30], cheeks: [[40, 29], [41, 29], [47, 28], [48, 28]] },
}
export interface Figure { k: number; w: number; h: number; /** the middle of the face */ face: [number, number]; of: (m: Mood, shut: boolean) => HTMLCanvasElement }
const KEY = 'pokedex.pictures.v1'
const stored = (): Record<string, string> => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>; return x && typeof x === 'object' ? x : {} } catch { return {} } }
export const picturesKept = (): string[] => Object.keys(stored()).filter((k) => Object.hasOwn(FACES, k))
/** Take the file in. Says how many pictures it held; nothing but small pictures of people we know is kept. */
export function keepPictures(text: string): number {
  let x: { kind?: string; pictures?: Record<string, unknown> }
  try { x = JSON.parse(text) as typeof x } catch { return 0 }
  if (x?.kind !== 'pokedex-pictures' || !x.pictures) return 0
  const ok = Object.fromEntries(Object.entries(x.pictures).filter(([k, v]) => Object.hasOwn(FACES, k) && typeof v === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) && v.length < 80_000)), n = Object.keys(ok).length
  if (n) { try { localStorage.setItem(KEY, JSON.stringify({ ...stored(), ...ok })) } catch { return 0 } kept.clear() }
  return n
}
const kept = new Map<string, Promise<Figure | null>>()
export function figure(id: string): Promise<Figure | null> {
  let f = kept.get(id); if (f) return f
  f = new Promise((ok) => {
    const i = new Image(), face = FACES[id], src = stored()[id]; if (!face || !src) { ok(null); return }
    i.onerror = () => ok(null)
    i.onload = () => {
      const made = new Map<string, HTMLCanvasElement>(), of = (m: Mood, shut: boolean): HTMLCanvasElement => {
        const key = m + shut; let c = made.get(key); if (c) return c
        c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d')!; g.drawImage(i, 0, 0); const dot = (x: number, y: number, s: string) => { g.fillStyle = s; g.fillRect(x, y, 1, 1) }, [a, b, y] = face.mouth
        if (m === 'blush' || m === 'shut') for (const [x, q] of face.cheeks) dot(x, q, face.pink)
        if (shut || m === 'shut') for (const [x, q, w, h, low] of face.eyes) { g.fillStyle = face.skin; g.fillRect(x, q, w, h); g.fillStyle = face.lash; g.fillRect(x, low, w, 1) }
        if (m === 'smile' || m === 'blush') { dot(a - 1, y - 1, face.lip); dot(b + 1, y - 1, face.lip); for (let x = a; x <= b; x++) dot(x, y, face.lip) } else if (m === 'shock') for (let x = a; x <= b; x++) { dot(x, y, face.lip); dot(x, y + 1, face.lash) }
        made.set(key, c); return c
      }
      ok({ face: [Math.round((face.mouth[0] + face.mouth[1]) / 2), face.eyes[0][1]], k: face.k, w: i.naturalWidth, h: i.naturalHeight, of })
    }
    i.src = src
  })
  kept.set(id, f); return f
}
