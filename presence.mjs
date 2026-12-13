import { WebSocketServer, WebSocket } from 'ws'
import { defaultPose, reactions, hall } from './src/common.js'

export function attachPresence(http, initialFlowers = 0) {
  const server = new WebSocketServer({ noServer: true, maxPayload: 1024 })
  const users = new Map()
  let nextID = 0,
    flowers = initialFlowers
  http.on('upgrade', (request, socket, head) => {
    if (request.url !== '/presence') return
    server.handleUpgrade(request, socket, head, (ws) => server.emit('connection', ws))
  })
  function broadcast(message, except) {
    const packet = JSON.stringify(message)
    for (const socket of users.keys()) {
      if (socket !== except && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 65536)
        socket.send(packet)
    }
  }
  server.on('connection', (socket) => {
    const user = { ...defaultPose, id: ++nextID }
    let pinged = false,
      lastMove = 0,
      lastAction = 0
    const keepAlive = setInterval(() => {
      if (pinged) return socket.terminate()
      pinged = true
      socket.ping()
    }, 25000)
    socket.on('pong', () => {
      pinged = false
    })
    socket.on('error', () => socket.terminate())
    socket.send(JSON.stringify({ type: 'welcome', id: user.id, others: [...users.values()], flowers }))
    users.set(socket, user)
    broadcast({ type: 'join', user }, socket)
    socket.on('message', (packet) => {
      let data
      try {
        data = JSON.parse(packet)
      } catch {
        return
      }
      const now = Date.now()
      if (data?.type === 'move' && now - lastMove >= 40) {
        const { x, z, yaw, speed, room } = data
        if (
          ![x, z, yaw, speed].every(Number.isFinite) ||
          ![0, 1].includes(room) ||
          Math.abs(x) > 30 ||
          (room === 1 ? z < hall.rear || z > hall.front : Math.abs(z) > 35) ||
          speed < 0 ||
          speed > 1 ||
          Math.abs(yaw) > 7
        )
          return
        lastMove = now
        Object.assign(user, { x, z, yaw, speed, room })
        broadcast({ type: 'move', user }, socket)
      } else if (data?.type === 'action' && now - lastAction >= 1000) {
        const { action } = data
        if (action === 'flower' && user.room === 0) flowers++
        else if (!Number.isInteger(action) || !reactions[action]) return
        lastAction = now
        broadcast({ type: 'action', id: user.id, action, flowers })
      }
    })
    socket.on('close', () => {
      clearInterval(keepAlive)
      users.delete(socket)
      broadcast({ type: 'leave', id: user.id })
    })
  })
  http.on('close', () => {
    for (const socket of users.keys()) socket.terminate()
    server.close()
  })
}
