// first, so a fixture's own memory is in place before anything reads this device's
import './lib/fixture-boot.ts'
import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/silkscreen/latin-400.css'
import '@fontsource/silkscreen/latin-700.css'
import '@fontsource/space-grotesk/latin-400.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/pixelify-sans/latin-400.css'
import '@fontsource/pixelify-sans/latin-600.css'
import '@fontsource/lilita-one/latin-400.css'
import './styles/index.css'
import { Root } from './Root.tsx'
import { Classic, KitPage, fetchRest } from './lib/later.ts'
import { installSpriteFallback } from './lib/sprite-fallback.ts'

installSpriteFallback()

// ?kit shows the kit page: the pieces of the new look, on stand-in art
const ask = new URLSearchParams(location.search)
const kit = ask.has('kit')
// the journey's world once it has begun, the screens from before it until then (Root.tsx); ?classic opens those at any time
const classic = ask.has('classic')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={null}>{kit ? <KitPage /> : classic ? <Classic /> : <Root />}</Suspense>
  </StrictMode>,
)

fetchRest()

// Installable and usable offline: the shell and every sprite seen once are cached.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch((err) => console.warn('Service worker registration failed; carrying on without offline support', err)))
}
