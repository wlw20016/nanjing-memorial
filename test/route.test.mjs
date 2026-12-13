import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { move, clearance } from '../src/walk.js'
import { exhibits, memorial } from '../src/archive.js'
import { defaultPose, plaza, hall } from '../src/common.js'
import { boards, rowAt, rowViews, stops } from '../src/gallery.js'

test('广场到入口与原路出馆', () => {
  const p = { ...defaultPose, x: plaza.doorX }
  let destination
  for (let i = 0; i < 90 && destination === undefined; i++) destination = move(p, 0, -0.15)
  assert.equal(destination, 1)
  assert.ok(p.z > plaza.doorZ)
  const q = { ...defaultPose, room: 1, z: -1.74 }
  for (let i = 0; i < 480; i++) assert.equal(move(q, 0, -0.19), undefined)
  assert.ok(q.z >= hall.rear + 1.2 && q.z < hall.rear + 1.7)
  destination = undefined
  for (let i = 0; i < 480 && destination === undefined; i++) destination = move(q, 0, 0.19)
  assert.equal(destination, 0)
  assert.ok(q.z < 3)
})
test('人物与相机均受雕像底座和展板阻挡', () => {
  const p = { ...defaultPose, x: plaza.statueX }
  assert.ok(clearance(p, 0, -1, 9) < plaza.statueZ * -1)
  for (let i = 0; i < 32; i++) move(p, 0, -0.23)
  assert.ok(p.z > plaza.statueZ + 1.5)
  for (const { x, z, angle } of boards) {
    const dx = Math.sin(angle),
      dz = Math.cos(angle)
    const q = { ...defaultPose, room: 1, x: x + dx * 3, z: z + dz * 3 }
    assert.ok(clearance(q, -dx, -dz, 5) < 3)
    for (let i = 0; i < 32; i++) move(q, -dx * 0.16, -dz * 0.16)
    assert.ok((q.x - x) * dx + (q.z - z) * dz > 0.56)
  }
})
test('每个展位都关联本地原图、照片来源和史料链接', () => {
  assert.equal(boards.length, 12)
  for (const [i, item] of exhibits.entries()) {
    assert.equal(item, boards[i].exhibit)
    assert.ok(existsSync('public/' + item.image))
    for (const url of [item.url, item.reference]) assert.equal(new URL(url).protocol, 'https:')
    for (const field of ['caption', 'date', 'text', 'source', 'credit']) assert.ok(item[field].length > 0)
  }
})

test('展板、讲解和纪念墙共用序号和展厅位置', () => {
  assert.equal(stops.at(-1).exhibit, memorial)
  assert.equal(rowViews.length, 7)
  for (const [i, stop] of stops.entries()) {
    const e = stop.exhibit
    assert.equal(+e.id, i + 1)
    assert(e.narration.length > 50)
    assert(existsSync('public/audio/' + e.id + '.mp3'))
    assert(existsSync('public/' + e.image))
    const row = Math.floor(i / 2)
    assert.equal(rowAt(rowViews[row].z), row)
    assert(rowViews[row].z > stop.z)
    assert(rowViews[row].z < hall.front)
  }
  assert.equal(memorial.title, '30万人以上')
  assert.match(memorial.text, /被害总数达三十万人以上/)
  assert.match(memorial.url, /page=3$/)
})
