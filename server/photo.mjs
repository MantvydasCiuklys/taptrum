const prefix = 'data:image/jpeg;base64,'

export function validPreview(value) {
  if (typeof value !== 'string' || value.length > 60000 || !value.startsWith(prefix)) return false
  let bytes
  try { bytes = atob(value.slice(prefix.length)) } catch { return false }
  const byte = i => bytes.charCodeAt(i)
  const word = i => byte(i) * 256 + byte(i + 1)
  if (word(0) !== 0xffd8 || word(bytes.length - 2) !== 0xffd9) return false
  // Accept bounded canvas exports. Reject EXIF, comments, unknown frame
  // formats and embedded thumbnails, even for direct socket submissions.
  let frame = false
  for (let i = 2; i < bytes.length - 2;) {
    if (byte(i++) !== 0xff) return false
    const marker = byte(i++)
    const size = word(i)
    if (size < 2 || i + size >= bytes.length - 2) return false
    if (marker === 0xda) return frame && size >= 8
    if (marker === 0xc0 || marker === 0xc2) {
      if (frame || size < 11 || byte(i + 2) !== 8) return false
      const width = word(i + 5), height = word(i + 3)
      if (Math.min(width, height) < 8 || Math.max(width, height) > 768) return false
      frame = true
    } else if (marker === 0xe0) {
      if (size !== 16 || bytes.slice(i+2, i+7) !== 'JFIF\0') return false
    } else if (![0xdb, 0xc4, 0xdd, 0xe2, 0xee].includes(marker)) return false
    i += size
  }
  return false
}
