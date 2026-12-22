import '@fontsource-variable/manrope/index.css'
import '@fontsource/barlow-condensed/latin-800-italic.css'
import './ui/style.css'
import { Game } from './game/game'

try {
  const app = new Game()
  if (import.meta.env.DEV) Object.assign(window, { riverbeam: app })
} catch (error) {
  console.error(error)
  const ui = document.querySelector('#ui')!
  ui.innerHTML =
    '<section class="dialog fallback"><h2>Riverbeam could not start</h2><p>Please use a desktop browser with WebGL 2 and hardware acceleration enabled.</p><button class="primary" onclick="location.reload()">Try again</button></section>'
}
