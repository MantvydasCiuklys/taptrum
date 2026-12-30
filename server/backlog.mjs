// Messages a device hasn't read yet wait in this process, which every room
// shares. Drawings and photos are large, so a device that stops reading but
// keeps asking for them could use up all the memory.
const maxUnread = 256

/**
 * Watches one connection and returns a function that sends a large reply once
 * the device has caught up. A newer reply with the same key replaces it.
 */
export function watchBacklog(socket) {
  const { conn } = socket
  const waiting = new Map()
  let closing = false
  conn.on('packetCreate', () => {
    if (closing || conn.writeBuffer.length < maxUnread) return
    closing = true
    // Finish the current broadcast before anyone leaves the room. Skip the
    // goodbye, which would join the same queue. The device then reconnects.
    setImmediate(() => {
      socket.disconnect(true)
      conn.close(true)
    })
  })
  conn.on('drain', () => {
    const ready = [...waiting.values()]
    waiting.clear()
    for (const send of ready) send()
  })
  return (key, send) => {
    if (conn.writeBuffer.length) waiting.set(key, send)
    else send()
  }
}
