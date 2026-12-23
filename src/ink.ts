import type { Point, Stroke } from './protocol'

// A phone reports a fast finger only every few dozen units, which used to show
// as corners on the big screen. Curve through the middle of each step instead,
// and keep the corners that somebody meant to draw.
const middle = ([ax, ay]: Point, [bx, by]: Point): Point => [(ax + bx) / 2, (ay + by) / 2]
const sharp = ([ax, ay]: Point, [bx, by]: Point, [cx, cy]: Point) => {
  const inX = bx - ax, inY = by - ay, outX = cx - bx, outY = cy - by
  return inX * outX + inY * outY < .35 * Math.hypot(inX, inY) * Math.hypot(outX, outY)
}

function style(ctx: CanvasRenderingContext2D, { color, size }: Stroke) {
  ctx.strokeStyle = ctx.fillStyle = color
  ctx.lineWidth = size
  ctx.lineJoin = ctx.lineCap = 'round'
}

/** Paint the part of a stroke that later points can't change, from point `from` on. */
export function settle(ctx: CanvasRenderingContext2D, stroke: Stroke, from = 1) {
  const { points } = stroke
  const first = Math.max(1, from)
  if (first > points.length - 2) return
  style(ctx, stroke)
  ctx.beginPath()
  ctx.moveTo(...(first === 1 ? points[0] : middle(points[first - 1], points[first])))
  for (let i = first; i < points.length - 1; i++) {
    const end = middle(points[i], points[i + 1])
    if (sharp(points[i - 1], points[i], points[i + 1])) {
      ctx.lineTo(...points[i])
      ctx.lineTo(...end)
    } else ctx.quadraticCurveTo(...points[i], ...end)
  }
  ctx.stroke()
}

/** Paint the rest, which reaches the newest point. */
export function tip(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  const { points, size } = stroke
  const last = points.at(-1)
  if (!last) return
  style(ctx, stroke)
  ctx.beginPath()
  if (points.length === 1) {
    ctx.arc(...last, size / 2, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  ctx.moveTo(...(points.length === 2 ? points[0] : middle(points[points.length - 2], last)))
  ctx.lineTo(...last)
  ctx.stroke()
}

export function paint(ctx: CanvasRenderingContext2D, stroke: Stroke) {
  settle(ctx, stroke)
  tip(ctx, stroke)
}

/** The same line as an SVG path, for drawings that appear inside a scene. */
export function outline(points: Point[]) {
  let path = ''
  const add = (command: string) => (...values: number[]) => { path += command + values.join(' ') }
  const pen = { moveTo: add('M'), lineTo: add('L'), quadraticCurveTo: add('Q'), beginPath() {}, stroke() {} }
  paint(pen as unknown as CanvasRenderingContext2D, { color: '', size: 1, points })
  return path
}
