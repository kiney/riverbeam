import { campaign } from '../src/core/levels'
import { bill } from '../src/core/model'
import { Simulation } from '../src/physics/simulation'
import { reference } from '../tests/fixtures'

// Keep calibration bridges in the test tree. This readout uses exactly
// the same solver as the browser and never writes to the player's profile.
const ruleset = process.argv.includes('--clearance') ? 'clearance' : 'classic'
const rows = campaign.flatMap((level, i) => {
  const { l, d } = reference(i, ruleset)
  return [0, 100, 250].map((start) => {
    const sim = new Simulation(l, d, ruleset)
    while (!sim.won && sim.tick < 5000) {
      if (sim.tick === start) sim.request()
      sim.step()
    }
    const { cost } = bill(d)
    if (!sim.won || sim.breaks || sim.collision || cost > level.budget) process.exitCode = 1
    const peak = sim.bridge.peakLink
    return {
      crossing: level.name,
      budget: level.budget,
      cost,
      request: start,
      dispatch: sim.events.find((e) => e.kind === 'phase')?.tick,
      arrival: sim.won || 'stalled',
      breaks: sim.breaks,
      peak: (sim.bridge.peak * 100).toFixed(2) + '%',
      peakTick: peak?.peakTick,
      load: peak && peak.peak < 0 ? 'compression' : 'tension',
    }
  })
})
console.table(rows)
