import { test } from 'node:test'
import assert from 'node:assert/strict'
import { baseLevel, pair } from '../src/core/levels'
import { Builder, copy, defaultPen, draw, erase, findNode, paste } from '../src/core/build'
import { bill, emptyDesign, point, unlimited, type Material } from '../src/core/model'
import { reference, rig, trussCase } from './fixtures'

test('the original six campaign fixtures go through the ordinary construction rules', () => {
  const sizes = [
    [2770, 14, 41, 3],
    [5619, 18, 56, 4],
    [4376, 16, 18, 5],
    [5068, 18, 38, 4],
    [6507, 21, 71, 6],
    [8077, 40, 46, 6],
  ]
  sizes.forEach((s, i) => {
    const { d } = reference(i)
    assert.deepEqual([bill(d).cost, d.nodes.length, d.edges.length, d.decks.length], s)
  })
  assert.equal(bill(reference(0, 'fan').d).cost, 1859)
  assert.equal(bill(reference(4, 'bare').d).cost, 4592)
  assert.equal(bill(reference(5, 'broken').d).cost, 8227)
  assert.equal(bill(trussCase(3, 15, 'steel', 2, false).d).cost, 4187)
})

test('exclusive length, snapping and atomic spending', () => {
  const l = baseLevel(40),
    pen = defaultPen(l),
    d = emptyDesign(l)
  const preview = (x: number, y = 0) => draw(l, d, 1, point(x, y, 5), pen)
  assert.equal(findNode(d, point(2.5, 0, 5))?.id, 1)
  assert.equal(findNode(d, point(5, 0, 5)), undefined)
  assert.ok(!preview(22.5).ok)
  assert.ok(preview(20, 10).ok)
  l.budget = 599
  assert.ok(!preview(20).ok)
  assert.equal(d.edges.length, 0)
  l.budget = 600
  l.stock.iron = 1
  assert.ok(!preview(20).ok)
  l.stock.iron = 2
  const result = preview(20)
  assert.ok(result.ok)
  assert.equal(result.price, 600)
  const b = new Builder(l, d)
  b.apply(result)
  assert.equal(b.value, result.draft)
  assert.ok(!b.apply(draw(l, b.value, result.end!.id, d.nodes[0], pen)))
  b.undo()
  assert.equal(b.value, d)
  b.redo()
  assert.equal(b.value, result.draft)
  b.undo()
  b.apply(preview(15))
  assert.ok(!b.canRedo)
})

test('free frames, anchor exceptions, cable, hydraulic and replacement costs', () => {
  const l = baseLevel(40),
    pen = defaultPen(l)
  const d = emptyDesign(l)
  pen.road = 'off'
  const make = (m: Material = 'iron', cross = true) => {
    l.stock[m] = unlimited
    pen.mat = m
    pen.cross = cross
    return draw(l, d, 1, point(20, 0, 5), pen)
  }
  assert.equal(make().cost, 405)
  d.nodes.forEach((n) => (n.fixed = false))
  assert.equal(make().cost, 442)
  assert.equal(make('steel').cost, 885)
  assert.equal(make('iron', false).cost, 275)
  assert.equal(make('cable').cost, 160)
  const hydraulics = make('hydraulic')
  assert.equal(hydraulics.cost, 800)
  pen.push = false
  l.stock.hydraulic = 3
  assert.ok(!draw(l, hydraulics.draft, hydraulics.end!.id, point(40, 0, 5), pen).ok)
  const frame = make()
  pen.road = 'auto'
  const replacement = draw(l, frame.draft, 1, point(20, 0, 5), pen)
  assert.equal(replacement.price, 158)
  assert.equal(replacement.draft.edges.length, 2)
})

test('paste is independent of fixed anchors, preserves geometry, and removal respects lane sharing', () => {
  const l = baseLevel(45)
  l.anchors = pair(0)
  const { b, line } = rig(l)
  line(0, 0, 15, 0)
  line(0, 0, 7.5, 10)
  line(15, 0, 7.5, 10)
  const clip = copy(
    b.value,
    b.value.nodes.map((n) => n.id),
    5,
  )!
  const result = paste(l, b.value, clip, point(30, 20, 5), true)
  assert.ok(result.ok)
  assert.equal(result.draft.nodes.filter((n) => n.fixed).length, 2)
  assert.equal(result.draft.decks.length, 2)
  const { l: two, d } = reference(4)
  const gone = erase(two, d, [], [], [d.decks[0].id])
  assert.equal(gone.removed.length, 1)
  assert.equal(gone.draft.decks.length, 5)
})

test('linked tracks honour budget and stock for the whole gesture and undo together', () => {
  const { l } = reference(4)
  const { pen, b } = rig(l)
  pen.both = true
  const p = point(15, 0, 10)
  const drawPair = () => draw(l, b.value, 1, p, pen)
  l.budget = 674
  assert.ok(!b.apply(drawPair()))
  l.budget = 675
  l.stock.iron = 2
  assert.ok(!b.apply(drawPair()))
  assert.ok(!b.canUndo)
  assert.equal(b.value.decks.length, 0)
  l.stock.iron = 3
  const draft = drawPair()
  assert.equal(draft.price, 675)
  assert.equal(draft.end?.z, 10)
  assert.ok(b.apply(draft))
  assert.equal(b.value.edges.length, 3)
  assert.equal(b.value.decks.length, 2)
  b.undo()
  assert.ok(!b.canUndo)
  assert.equal(b.value.edges.length, 0)
  b.redo()
  assert.equal(b.value.decks.length, 2)
})
