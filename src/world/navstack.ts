// What is open over the tabs, and the browser's history, kept as one thing. The phone's Back closes the top one; so does the Back on screen.
//
// One rule holds it together: every history entry of ours says how many things were open when it was made (`state.over`), so a pop never has
// to be counted, only read. Going to a tab closes everything and takes its entries with it: they used to stay behind, and Back then did nothing,
// once for each. Pure (the history is passed in), tested in tools/navstack.test.mjs.
export interface HistoryLike { readonly state: unknown; pushState(s: unknown, u: string): void; replaceState(s: unknown, u: string): void; go(n: number): void }
export interface NavStack<T> {
  get: () => readonly T[]
  open: (o: T) => void
  swap: (o: T) => void
  back: () => void
  /** close everything */
  clear: () => void
  /** call once, when popstate is being listened to: the answer to a step back must not come before there is anyone to hear it */
  begin: () => void
  /** the browser moved: call from popstate */
  popped: (state: unknown) => void
}
/** How many entries of ours are behind this one. A room opened by a link is open without one, so this is not always how many things are. */
const stepsIn = (s: unknown): number => { const n = (s as { steps?: unknown } | null)?.steps; return typeof n === 'number' && n >= 0 ? n : depthIn(s) }
const depthIn = (s: unknown): number => { const n = (s as { over?: unknown } | null)?.over; return typeof n === 'number' && n > 0 ? n : 0 }

export function navStack<T>(h: HistoryLike, first: T[], changed: (over: readonly T[]) => void): NavStack<T> {
  let over = [...first]
  // history.go answers later, with a pop. Whatever is asked for in between waits for it, or it would land on an entry about to be left.
  let moving = false
  const waiting: (() => void)[] = []
  // entries of ours behind this one: an open one from a link has none
  let behind = 0
  const set = (next: T[]) => { over = next; changed(over) }
  const travel = (n: number) => { moving = true; h.go(-n) }
  const when = (f: () => void) => { if (moving) waiting.push(f); else f() }
  // a reload keeps the entry it was on, and what was open is gone: go back to the one the app began at. Until then everything waits
  let left = stepsIn(h.state)
  if (left > 0) moving = true
  const nav: NavStack<T> = {
    get: () => over,
    open: (o) => when(() => { behind++; set([...over, o]); h.pushState({ over: over.length, steps: behind }, '') }),
    swap: (o) => when(() => set([...over.slice(0, -1), o])),
    // a second tap while the first is still closing something is the same tap
    back: () => { if (moving || !over.length) return; if (behind > 0) travel(1); else set(over.slice(0, -1)) },
    clear: () => when(() => { const n = behind; behind = 0; set([]); if (n > 0) travel(n) }),
    begin: () => { const n = left; left = 0; if (n > 0) travel(n) },
    popped: (state) => {
      moving = false
      const n = depthIn(state)
      // forward, to something that is no longer open: come back to where things stand
      if (n > over.length) return travel(n - over.length)
      const gone = over.length - n
      // the entry under a link's own room says nothing is open; that room stays until it is closed itself
      if (behind > 0) { set(over.slice(0, over.length - Math.min(gone, behind))); behind = Math.max(0, behind - gone) }
      while (!moving && waiting.length) waiting.shift()!()
    },
  }
  return nav
}
