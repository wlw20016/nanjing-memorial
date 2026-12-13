import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import WebSocket from 'ws'
import { attachPresence } from '../presence.mjs'
import { defaultPose, reactions } from '../src/common.js'

async function start(t) {
  const http = createServer()
  attachPresence(http)
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  const sockets = []
  t.after(async () => {
    for (const socket of sockets) socket.terminate()
    await new Promise((resolve) => http.close(resolve))
  })

  return async function visit() {
    const socket = new WebSocket(`ws://127.0.0.1:${http.address().port}/presence`)
    sockets.push(socket)
    // Queue messages immediately so a fast welcome or back-to-back broadcasts are never lost.
    const inbox = on(socket, 'message', { signal: t.signal, close: ['close'] })
    async function receive() {
      const { value, done } = await inbox.next()
      assert.ok(!done, 'WebSocket closed before the expected message')
      return JSON.parse(value[0])
    }
    const welcome = await receive()
    assert.equal(welcome.type, 'welcome')
    return {
      socket,
      receive,
      welcome,
      id: welcome.id,
      send: (message) => socket.send(JSON.stringify(message)),
    }
  }
}

const hall = { room: 1, x: -1.25, z: -72.5, yaw: 0.6, speed: 0.75 }

test('同步入馆、走动、表情、广场献花与离开，新访客收到当前状态', { timeout: 5000 }, async (t) => {
  const visit = await start(t)
  const a = await visit()
  const b = await visit()
  assert.notEqual(a.id, b.id)
  assert.deepEqual(a.welcome.others, [])
  assert.deepEqual(b.welcome.others, [{ ...defaultPose, id: a.id }])
  assert.deepEqual(await a.receive(), { type: 'join', user: { ...defaultPose, id: b.id } })

  a.send({ type: 'move', ...hall })
  assert.deepEqual(await b.receive(), { type: 'move', user: { ...hall, id: a.id } })

  for (const [sender, action, flowers] of [
    [a, 0, 0],
    [b, 'flower', 1],
  ]) {
    sender.send({ type: 'action', action })
    for (const client of [a, b]) {
      assert.deepEqual(await client.receive(), { type: 'action', id: sender.id, action, flowers })
    }
  }

  b.socket.close()
  assert.deepEqual(await a.receive(), { type: 'leave', id: b.id })
  const c = await visit()
  assert.deepEqual(c.welcome.others, [{ ...hall, id: a.id }])
  assert.equal(c.welcome.flowers, 1)
})

test('忽略无效消息、越界位置、未知表情及展厅内献花', { timeout: 5000 }, async (t) => {
  const visit = await start(t)
  const a = await visit()
  const b = await visit()
  assert.equal((await a.receive()).type, 'join')

  // A valid message on the same ordered connection marks the end of each invalid batch.
  a.socket.send('{')
  a.send(null)
  a.send({ type: 'unknown' })
  for (const bad of [{ room: 2 }, { x: '0' }, { z: 36 }, { yaw: 8 }, { speed: -1 }]) {
    a.send({ type: 'move', ...hall, ...bad })
  }
  a.send({ type: 'move', ...hall })
  assert.deepEqual(await b.receive(), { type: 'move', user: { ...hall, id: a.id } })

  for (const action of ['flower', '0', null, -1, 0.5, reactions.length]) {
    a.send({ type: 'action', action })
  }
  a.send({ type: 'action', action: 1 })
  for (const client of [a, b]) {
    assert.deepEqual(await client.receive(), { type: 'action', id: a.id, action: 1, flowers: 0 })
  }
})
