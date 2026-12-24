import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assignSplitSide, Builder, copy, defaultPen, erase, paste, toggleSplit } from '../src/core/build'
import { baseLevel } from '../src/core/levels'
import { bill, emptyDesign, point } from '../src/core/model'
import { splitPreview } from '../src/game/diagnosis'
import { splitEditor } from '../src/game/splits'
import { Structure } from '../src/physics/network'
import { lockKeeperLift, rig } from './fixtures'

test('one split edit moves the two matching arms without affecting the road, braces or other tower', () => {
  const { l, d } = lockKeeperLift()
  const b = new Builder(l, d)
  const pen = defaultPen(l)
  const panel = splitEditor(d, pen)!
  assert.equal(panel.sites.length, 2)
  assert.equal(panel.current.x, 40)
  const [arms, beams, braces] = panel.members
  assert.deepEqual(
    panel.members.map((m) => m.ends.length),
    [2, 2, 2],
  )
  assert.equal(arms.ends[0].edge.mat, 'hydraulic')
  assert.equal(arms.choice, 'auto')
  assert.equal(arms.side, 'left')
  assert.equal(beams.ends[0].joint.z, beams.target.z)
  assert.notEqual(braces.ends[0].joint.z, braces.target.z)
  const edit = assignSplitSide(l, d, arms.ends, 'right')
  assert.ok(b.apply(edit))
  assert.equal(edit.price, 0)
  assert.deepEqual(bill(b.value), bill(d))
  assert.deepEqual(edit.added, [])
  assert.deepEqual(edit.removed, [])
  assert.equal(b.value.edges.filter((e, i) => e !== d.edges[i]).length, 2)
  const bridge = new Structure(b.value)
  bridge.split()
  for (const { left, right } of bridge.splits) {
    const arm = bridge.links.find((k) => k.kind === 'hydraulic' && k.b.node === left.node)!
    const expected = left.x === 40 ? right : left
    assert.equal(arm.b, expected)
    const preview = splitPreview(b.value, b.value.nodes.find((n) => n.id === left.node)!)
    for (const [part, edges] of [
      [left, preview.left],
      [right, preview.right],
    ] as const) {
      assert.deepEqual(
        bridge.links.filter((k) => k.edge && (k.a === part || k.b === part)).map((k) => k.edge),
        edges.map((e) => e.id),
      )
    }
    const lift = bridge.decks[2]
    assert.ok(lift.points.includes(expected))
  }
  b.undo()
  assert.equal(b.value, d)
  assert.equal(splitEditor(b.value, pen)!.members[0].choice, 'auto')
  b.redo()
  assert.equal(splitEditor(b.value, pen)!.members[0].choice, 'right')
  assert.equal(assignSplitSide(l, b.value, arms.ends, 'right').ok, false)
  assert.ok(b.apply(assignSplitSide(l, b.value, arms.ends, 'auto')))
  assert.deepEqual(b.value, d)
})

test('an unlinked choice stays independent until the two attachments are edited together', () => {
  const { l, d } = lockKeeperLift()
  const pen = defaultPen(l)
  pen.mirror = false
  const s = splitEditor(d, pen)!
  assert.equal(s.sites.length, 4)
  assert.equal(s.members[0].ends.length, 1)
  const one = assignSplitSide(l, d, s.members[0].ends, 'right').draft
  const both = splitEditor(one, pen, s.current.id, true)!
  assert.equal(both.members[0].choice, 'mixed')
  assert.equal(both.members[0].side, 'mixed')
  assert.equal(splitEditor(one, pen, s.sites[1][0].id)!.members[0].choice, 'auto')
  const paired = assignSplitSide(l, one, both.members[0].ends, 'left').draft
  assert.equal(splitEditor(paired, pen, s.current.id, true)!.members[0].choice, 'left')
  const { joint, edge } = s.members[0].ends[0]
  assert.equal(assignSplitSide(l, d, [{ joint, edge: s.left.find((e) => e.deck)! }], 'right').ok, false)
  assert.equal(assignSplitSide(l, d, [{ joint: s.sites[2][0], edge }], 'right').ok, false)
  assert.equal(assignSplitSide(l, d, [{ joint: s.members[0].target, edge }], 'left').ok, false)
  assert.equal(assignSplitSide({ ...l, stock: {} }, d, s.members[0].ends, 'left').ok, false)
  const removed = erase(l, one, [], [edge.id])
  assert.ok(removed.ok)
  assert.equal(
    removed.draft.edges.some((e) => e.sideA || e.sideB),
    false,
  )
})

function splitCable() {
  const l = baseLevel(80)
  l.stock.cable = 2
  l.stock.hydraulic = 1
  const { b, pen, road, line, split } = rig(l)
  road(20)
  pen.mirror = false
  pen.mat = 'cable'
  line(20, 0, 60, 0)
  split(20)
  split(60)
  const [a, bEnd] = b.value.nodes.filter((n) => n.split)
  const edge = b.value.edges.find((e) => e.mat === 'cable')!
  const start = [{ joint: a, edge }],
    end = [{ joint: bEnd, edge }]
  return { l, b, pen, start, end, edge }
}

test('the two ends of a cable can follow different halves across repeated openings and joins', () => {
  const { l, b, pen, start, end, edge } = splitCable()
  assert.ok(b.apply(assignSplitSide(l, b.value, start, 'left')))
  assert.ok(b.apply(assignSplitSide(l, b.value, end, 'right')))
  const bridge = new Structure(b.value)
  const segments = bridge.links.filter((k) => k.edge === edge.id)
  assert.equal(segments.length, 3)
  for (let i = 0; i < 2; i++) {
    bridge.split()
    assert.equal(segments[0].a, bridge.splits[0].left)
    assert.equal(segments.at(-1)!.b, bridge.splits[1].right)
    assert.equal(bridge.lock(), 2)
  }
  const join = () => toggleSplit(l, b.value, edge.a, pen)
  assert.ok(b.apply(join()))
  assert.ok(b.apply(join()))
  const updated = b.value.edges.find((e) => e.id === edge.id)!
  assert.equal(updated.sideA, undefined)
  assert.equal(updated.sideB, 'right')
  b.undo()
  b.undo()
  assert.equal(b.value.edges.find((e) => e.id === edge.id)!.sideA, 'left')
})

test('Auto still checks the deformed first cable segment at the instant of separation', () => {
  const { l, b, start, edge } = splitCable()
  assert.ok(splitPreview(b.value, start[0].joint).right.includes(edge))
  for (const side of ['auto', 'right'] as const) {
    const d = side === 'auto' ? b.value : assignSplitSide(l, b.value, start, side).draft
    const bridge = new Structure(d)
    const first = bridge.links.find((k) => k.edge === edge.id)!
    first.b.x = first.a.x + 1
    bridge.split()
    assert.equal(first.a, side === 'auto' ? bridge.splits[0].left : bridge.splits[0].right)
  }
})

test('a pasted member keeps its explicit ends and swaps left and right when flipped', () => {
  const { l, b, start, end, edge } = splitCable()
  assert.ok(b.apply(assignSplitSide(l, b.value, start, 'left')))
  assert.ok(b.apply(assignSplitSide(l, b.value, end, 'right')))
  const clip = copy(b.value, [edge.a, edge.b], 5)!
  for (const flip of [true, false]) {
    const edit = paste(l, emptyDesign(l), clip, point(40, 5, 5), flip)
    assert.ok(edit.ok, edit.error)
    assert.equal(edit.draft.nodes.filter((n) => n.split).length, 2)
    assert.equal(edit.added[0].sideA, flip ? 'right' : 'left')
    assert.equal(edit.added[0].sideB, flip ? 'left' : 'right')
  }
})
