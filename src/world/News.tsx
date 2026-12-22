// News at the camp, in place of the old window: a place that opened, a badge, somebody grown. One thing at a time, each a scene of its own (NewsShow.tsx),
// biggest first. This half keeps the line: what is new, what still waits from last time, and whose turn it is. It says nothing before "Good morning".
import { useEffect, useRef, useState } from 'react'
import type { Moment } from '../../core/fold.ts'
import { newsKey } from '../../core/events.ts'
import { freshMoments, SEEN_KEY } from '../Recap.tsx'
import { orNewer } from '../lib/later.ts'
import { mine } from '../lib/mine.ts'
import { markTold, type View } from '../lib/store.ts'
import { RANK, useOverlay } from '../screens/overlay.ts'
import { nightKey } from './Morning.tsx'
import { campTells, doneWaiting, inPage, keepWaiting, pagesOf, readWaiting, say, stillNews, toldKeysOf, type Page } from './news.ts'
import type { Nav } from './Shell.tsx'

type Show = (typeof import('./NewsShow.tsx'))['NewsShow']
const load = orNewer(() => import('./NewsShow.tsx'))

/** Is an evolution being played at the camp? It is drawn straight onto the shell and takes no turn of its own, so it is looked for there. */
function useCeremony(): boolean {
  const [on, set] = useState(false)
  useEffect(() => {
    const box = document.querySelector('.w-shell')
    if (!box) return
    const look = () => set(Boolean(box.querySelector(':scope > .evolve24'))), eye = new MutationObserver(look)
    look(); eye.observe(box, { childList: true })
    return () => eye.disconnect()
  }, [])
  return on
}

export function News({ view, nav }: { view: View; nav: Nav }) {
  const { game, today, told } = view
  const [pages, setPages] = useState<Page[]>([]), [Draw, setDraw] = useState<Show | null>(null)
  const count = game.moments.length
  // kept in a line on this device until each has been on the screen: reading them here marks them read (freshMoments), not told
  useEffect(() => {
    let first = true
    try { first = localStorage.getItem(mine(SEEN_KEY)) === null } catch { /* no storage: nothing waits */ }
    const since = view.facts.find((f) => f.journey)?.day, waits = new Set(first ? [] : readWaiting())
    const all = [...new Set([...game.moments.filter((m) => waits.has(newsKey(m)) && stillNews(m, told)), ...freshMoments(game, today, told)])].filter((m) => say(m, game))
    keepWaiting(all.map(newsKey))
    const now = all.filter((m) => !campTells(game, m, since))
    setPages((cur) => {
      const had = new Set(cur.flatMap(inPage).map(newsKey)), more = now.filter((m) => !had.has(newsKey(m)))
      return !more.length ? cur : cur.length ? [cur[0], ...pagesOf([...cur.slice(1).flatMap(inPage), ...more])] : pagesOf(more)
    })
    // `view` is read as it stands when the count of moments changes
  }, [count, today])
  const waiting = pages.length > 0, ceremony = useCeremony()
  const dawn = game.trips.night?.day === game.today.day && !told.has(nightKey(game.today.day))
  const turn = useOverlay(waiting && !dawn, RANK.news)
  // the scenes come in once there is something to show; without them it all waits for the next start
  useEffect(() => { if (waiting && !Draw) load().then((m) => setDraw(() => m.NewsShow), () => setPages([])) }, [waiting])
  const all = useRef(0); if (!waiting) all.current = 0; else all.current = Math.max(all.current, pages.length)
  if (!waiting || !turn || ceremony || !Draw) return null
  const page = pages[0], ms: Moment[] = inPage(page)
  return <Draw key={ms.map(newsKey).join()} game={game} today={today} nav={nav} page={page} left={pages.length} of={all.current}
    onSeen={() => { doneWaiting(ms); markTold(toldKeysOf(ms)) }} onNext={() => setPages((p) => p.slice(1))} />
}
