import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inspect } from '../src/core/author'
import { campaign, chapters, chapterSize } from '../src/core/levels'
import { bill } from '../src/core/model'
import { Simulation } from '../src/physics/simulation'
import { reference } from './fixtures'

test('all four chapters have unique sites, traffic, hints and complete authoring data', () => {
  assert.equal(campaign.length, chapters.length * chapterSize)
  assert.equal(campaign.length, 24)
  for (const key of ['id', 'name'] as const)
    assert.equal(new Set(campaign.map((l) => l[key])).size, campaign.length)
  for (const l of campaign) {
    assert.equal(l.tips.length, 3, l.name)
    assert.deepEqual(inspect(l), { errors: [], warnings: [] }, l.name)
    assert.ok(l.target && l.target < l.budget, l.name)
  }
})

for (let i = chapterSize; i < campaign.length; i++) {
  test(
    campaign[i].name + ' meets the savings target and clears every phase at three dispatch times',
    () => {
      const { l, d } = reference(i)
      assert.ok(bill(d).cost <= l.target!)
      for (const start of [0, 100, 250]) {
        const sim = new Simulation(l, d)
        while (!sim.won && !sim.firstBreak && sim.tick < 6000) {
          if (sim.tick === start) sim.request()
          sim.step()
        }
        const result = 'request ' + start + ', phase ' + sim.phase + ', tick ' + sim.tick
        assert.equal(sim.breaks, 0, result)
        assert.ok(!sim.collision && sim.won && !sim.skipped, result)
        assert.equal(sim.phase, l.phases.length + 1)
        assert.deepEqual(
          sim.events.filter((e) => e.kind === 'phase').map((e) => e.phase),
          Array.from({ length: sim.phase }, (_, j) => j + 1),
        )
        const count = (kind: string) => sim.events.filter((e) => e.kind === kind).length
        assert.equal(count('split'), l.phases.filter((p) => p.type === 'open').length)
        assert.equal(count('lock'), l.phases.filter((p) => p.type === 'close').length)
      }
    },
  )
}
