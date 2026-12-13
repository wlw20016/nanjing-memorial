import assert from 'node:assert/strict'
import { on } from 'node:events'
import WebSocket from 'ws'
import { defaultPose } from '../src/common.js'

const site = new URL(process.env.SITE_URL || 'http://localhost:4173')
const endpoint = new URL('/presence', site)
endpoint.protocol = site.protocol === 'https:' ? 'wss:' : 'ws:'
const sockets = []
const signal = AbortSignal.timeout(30000)

async function visit() {
  const socket = new WebSocket(endpoint, { origin: site.origin, handshakeTimeout: 12000 })
  sockets.push(socket)
  const inbox = on(socket, 'message', { signal })
  async function receive(filter) {
    while (true) {
      const { value } = await inbox.next()
      const data = JSON.parse(value[0])
      if (filter(data)) return data
    }
  }
  const { id } = await receive((m) => m.type === 'welcome')
  return { id, receive, send: (data) => socket.send(JSON.stringify(data)) }
}

try {
  const home = await fetch(site, { signal })
  assert.equal(home.status, 200)
  assert.match(await home.text(), /南京大屠杀死难者线上纪念馆/)
  const clip = await fetch(new URL('/video/memorial.mp4', site), { headers: { Range: 'bytes=0-31' }, signal })
  assert.equal(clip.status, 206)
  assert.match(clip.headers.get('content-type'), /^video\/mp4/)
  assert.equal((await clip.arrayBuffer()).byteLength, 32)
  console.log('Page and seekable film OK')
  const first = await visit()
  const second = await visit()
  await first.receive((m) => m.type === 'join' && m.user.id === second.id)
  second.send({ type: 'move', ...defaultPose, room: 1, z: -1.5 })
  const movement = await first.receive((m) => m.type === 'move' && m.user.id === second.id)
  assert.equal(movement.user.z, -1.5)
  assert.equal(movement.user.room, 1)
  first.send({ type: 'action', action: 1 })
  const reaction = await second.receive((m) => m.type === 'action' && m.id === first.id)
  assert.equal(reaction.action, 1)
  console.log('WebSocket clients exchanged movement and reaction on', site.origin)
} finally {
  for (const socket of sockets) socket.close()
}
