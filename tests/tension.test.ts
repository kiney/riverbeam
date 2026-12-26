import { test } from 'node:test'
import assert from 'node:assert/strict'
import { campaign } from '../src/core/levels'
import { byId } from '../src/core/model'
import { Simulation } from '../src/physics/simulation'
import { Lens } from '../src/view/camera'
import { reference } from './fixtures'

const site = (id: string) => reference(campaign.findIndex((l) => l.id === id))

test('the main cable controls below the rails stay above the toolbar in both modes', () => {
  const lens = new Lens()
  for (const id of ['hammock', 'weave']) {
    const { l, strokes } = site(id)
    for (const [width, height] of [
      [1024, 640],
      [1366, 768],
      [1920, 800],
    ]) {
      lens.width = width
      lens.height = height
      for (const clearance of [false, true]) {
        lens.go(lens.setup(l, 'build', clearance))
        for (const stroke of strokes) {
          if (!('control' in stroke) || !stroke.control) continue
          const p = lens.project(stroke.control)
          assert.ok(p.visible && p.y < height - 130, l.name)
        }
      }
    }
  }
})

test('the backstay and the short ties on the drawbridge carry essential tension', () => {
  for (const id of ['backstay', 'drawstrings']) {
    const { l, d } = site(id)
    const nodes = byId(d.nodes)
    const ties = d.edges.filter(
      (e) => e.mat === 'cable' && (id === 'drawstrings' || [e.a, e.b].some((n) => nodes.get(n)!.x === 0)),
    )
    assert.equal(ties.length, id === 'backstay' ? 2 : 4)
    const cut = new Simulation(l, { ...d, edges: d.edges.filter((e) => !ties.includes(e)) })
    for (let t = 0; t < 100 && !cut.firstBreak; t++) cut.step()
    assert.ok(cut.firstBreak, l.name)
  }
})

test('Floating Spires carries a continuous track with two compression frames connected only by cables', () => {
  const { l, d } = site('spires')
  const track = new Set(d.decks.flatMap((f) => f.corners))
  const steel = d.edges.filter((e) => e.mat === 'steel')
  const frame = new Set(steel.flatMap((e) => [e.a, e.b]))
  const nodes = byId(d.nodes)
  assert.equal(frame.size, 8)
  for (const id of frame) {
    assert.ok(!nodes.get(id)!.fixed && !track.has(id))
    assert.ok(d.edges.some((e) => e.mat === 'cable' && (e.a === id || e.b === id)))
  }
  for (const e of d.edges) {
    if (frame.has(e.a) !== frame.has(e.b)) assert.equal(e.mat, 'cable')
    if (e.mat === 'steel') assert.equal(nodes.get(e.a)!.x, nodes.get(e.b)!.x)
  }
  assert.equal(d.decks.length, 4)
  for (const [i, deck] of d.decks.entries()) {
    const [a, b, c, back] = deck.corners
    if (i) assert.deepEqual([a, back], d.decks[i - 1].corners.slice(1, 3))
    else assert.equal(nodes.get(a)!.x, 0)
    assert.equal(nodes.get(b)!.x, nodes.get(c)!.x)
    assert.equal(nodes.get(b)!.x, (i + 1) * 20)
  }
  const s = new Simulation(l, d, 'clearance')
  s.request()
  while (!s.won && s.tick < 1500) s.step()
  assert.ok(s.won && !s.breaks && !s.events.some((e) => e.kind === 'coupler'))
  const posts = s.bridge.links.filter((k) => k.kind === 'steel' && !k.thin)
  assert.equal(posts.length, 4)
  assert.ok(posts.every((k) => k.peak < 0))
})
