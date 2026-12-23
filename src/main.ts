import './ui/style.css'
import { Game } from './game/game'

function start() {
  try {
    const app = new Game()
    if (import.meta.env.DEV) Object.assign(window, { riverbeam: app })
  } catch (error) {
    console.error(error)
    const ui = document.querySelector('#ui')!
    ui.innerHTML =
      '<section class="dialog fallback"><h2>Riverbeam could not start</h2><p>Please use a desktop browser with WebGL 2 and hardware acceleration enabled.</p><button class="primary" onclick="location.reload()">Try again</button></section>'
  }
  requestAnimationFrame(() => document.getElementById('boot')?.remove())
}

// Give the browser a first paint before allocating the WebGL context,
// including when all script and font data comes from one local file.
requestAnimationFrame(() => requestAnimationFrame(start))
