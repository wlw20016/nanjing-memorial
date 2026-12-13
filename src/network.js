import { $ } from './ui.js'

export function connect(pose, handlers) {
  // GitHub Pages is a standalone tour without a WebSocket backend.
  if (import.meta.env.MODE === 'pages') return () => false
  $('.status').hidden = false
  let socket,
    self,
    sent = '',
    retry = 750
  function status(connected) {
    $('.status').classList.toggle('connected', connected)
    $('#online').textContent = connected ? handlers.size() + 1 + ' 人在线' : '单人参观'
  }
  function open() {
    socket = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/presence',
    )
    socket.onmessage = ({ data }) => {
      const msg = JSON.parse(data)
      switch (msg.type) {
        case 'welcome':
          self = msg.id
          retry = 750
          sent = ''
          msg.others.forEach(handlers.add)
          handlers.flowers(msg.flowers)
          status(true)
          break
        case 'join':
          handlers.add(msg.user)
          status(true)
          break
        case 'move':
          handlers.move(msg.user)
          break
        case 'leave':
          handlers.remove(msg.id)
          status(true)
          break
        case 'action':
          if (msg.action === 'flower') handlers.flowers(msg.flowers)
          if (msg.id !== self) handlers.react(msg.id, msg.action)
          break
      }
    }
    socket.onclose = () => {
      handlers.clear()
      status(false)
      setTimeout(open, retry)
      retry = Math.min(retry * 2, 12000)
    }
  }
  open()
  setInterval(() => {
    if (socket.readyState !== WebSocket.OPEN) return
    const state = JSON.stringify({ type: 'move', ...pose }, (key, v) =>
      typeof v === 'number' ? Math.round(v * 1000) / 1000 : v,
    )
    if (state !== sent) {
      sent = state
      socket.send(state)
    }
  }, 84)
  return (action) => {
    if (socket.readyState !== WebSocket.OPEN) return false
    socket.send(JSON.stringify({ type: 'action', action }))
    return true
  }
}
