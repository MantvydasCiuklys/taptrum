import { memo, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { Check, Eraser, Redo2, Trash2, Undo2 } from 'lucide-react'
import { liveDrawingLimits } from '../shared/drawingLimits.mjs'
import type { Socket } from 'socket.io-client'
import { paint, settle, tip } from './ink'
import type { Ink, Point, Stroke } from './protocol'
import { MAX_STROKES, readDraft, saveDraft, snapshot } from './drawingDraft'
import './drawing.css'

const palette = [
  ['Ink', '#221936'], ['Red', '#f13356'], ['Orange', '#ff8b29'],
  ['Yellow', '#ffdc35'], ['Green', '#36d988'], ['Blue', '#3283ff'],
  ['Purple', '#9d55f8'],
]
const widths = ['Fine', 'Medium', 'Bold']
const white = '#ffffff'

// Coordinates on the wire stay in an 800 × 500 space on every device.
function point(event: PointerEvent<HTMLCanvasElement>): Point {
  const box = event.currentTarget.getBoundingClientRect()
  return [
    Math.min(800, Math.max(0, Math.round(800 * (event.clientX - box.left) / box.width))),
    Math.min(500, Math.max(0, Math.round(500 * (event.clientY - box.top) / box.height))),
  ]
}

export function redraw(ctx: CanvasRenderingContext2D, strokes: Stroke[]) {
  ctx.fillStyle = white
  ctx.fillRect(0, 0, 800, 500)
  strokes.forEach(stroke => paint(ctx, stroke))
}

export const Picture = memo(function Picture({ strokes }: { strokes: Stroke[] }) {
  const board = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    redraw(board.current!.getContext('2d')!, strokes)
  }, [strokes])
  return <div className="sketch-board">
    <canvas ref={board} width={800} height={500} aria-label="Previous drawing" />
  </div>
})

type Props = { socket: Socket; canDraw: boolean; active: boolean; position?:string; finished?:(canvas:HTMLCanvasElement|null)=>void }
type Draft = { draftKey: string; onChange: (strokes: Stroke[]) => void }

export default function Drawing(props: Props) {
  return <Board {...props} />
}

export function LocalDrawing({ draftKey, onChange, disabled }: Draft & { disabled: boolean }) {
  return <Board key={draftKey} draftKey={draftKey} onChange={onChange} canDraw={!disabled} active />
}

type BoardProps = Omit<Props, 'socket'> & Partial<Draft> & { socket?: Socket }

function Board({ socket, canDraw, active, draftKey, onChange, position, finished }: BoardProps) {
  const board = useRef<HTMLCanvasElement>(null)
  // Everything but the tip of the newest stroke. The tip moves with the finger.
  const settled = useRef<CanvasRenderingContext2D | null>(null)
  const strokes = useRef<Stroke[]>([])
  const pointCount = useRef(0)
  // Only the artist keeps undone strokes. No draft, poster or submission
  // includes them. A new stroke starts a fresh branch of the drawing.
  const undone = useRef<Stroke[]>([])
  const [canRedo, setCanRedo] = useState(false)
  const pointer = useRef<{ id: number; type: string } | null>(null)
  const lastPen = useRef(-Infinity)
  const queued = useRef<Point[]>([])
  const timer = useRef<number | undefined>(undefined)
  const notify = useRef(onChange)
  const restored = useRef(false)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState<'empty' | 'open' | 'full'>('empty')
  const hasInk = status !== 'empty'
  const [color, setColor] = useState(palette[0][1])
  const [weight, setWeight] = useState(1)
  const [erasing, setErasing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const editable = canDraw && active
  useEffect(()=>{
    if(finished)finished(!active&&ready&&hasInk?board.current:null)
  },[finished,active,ready,hasInk])

  useLayoutEffect(() => { notify.current = onChange }, [onChange])

  function full(length: number) {
    return socket ? length >= liveDrawingLimits.strokes || pointCount.current >= liveDrawingLimits.points : length >= MAX_STROKES
  }

  function updateStatus(length: number) {
    setStatus(!length ? 'empty' : full(length) ? 'full' : 'open')
    if (!length) setErasing(false)
  }

  function show(lines: Stroke[]) {
    const ctx = board.current?.getContext('2d')
    if (!ctx || !settled.current) return
    ctx.drawImage(settled.current.canvas, 0, 0, 800, 500)
    if (lines.length) tip(ctx, lines[lines.length - 1])
  }

  function repaint(lines: Stroke[]) {
    if (!settled.current) {
      const canvas = document.createElement('canvas')
      canvas.width = 1600
      canvas.height = 1000
      settled.current = canvas.getContext('2d')!
      settled.current.setTransform(2, 0, 0, 2, 0, 0)
    }
    redraw(settled.current, lines.slice(0, -1))
    if (lines.length) settle(settled.current, lines[lines.length - 1])
    show(lines)
  }

  function apply(ink: Ink) {
    const lines = strokes.current
    const line = lines.at(-1)
    if (ink.op === 'add') {
      if (!line || !settled.current) return
      const from = line.points.length - 1
      line.points.push(...ink.points)
      pointCount.current += ink.points.length
      if (socket && pointCount.current >= liveDrawingLimits.points) updateStatus(lines.length)
      settle(settled.current, line, from)
      show(lines)
      return
    }
    if (ink.op === 'start') {
      if (line && settled.current) tip(settled.current, line)
      // A redo starts with a whole stroke, or the first batch thereof.
      if (ink.stroke.points.length > 1 && settled.current) settle(settled.current, ink.stroke)
      lines.push({ ...ink.stroke, points: [...ink.stroke.points] })
      pointCount.current += ink.stroke.points.length
      show(lines)
    } else {
      if (ink.op === 'undo') pointCount.current -= lines.pop()?.points.length ?? 0
      else {
        lines.length = 0
        pointCount.current = 0
      }
      repaint(lines)
    }
    updateStatus(lines.length)
  }

  function resetPointer() {
    window.clearTimeout(timer.current)
    timer.current = undefined
    queued.current = []
    pointer.current = null
  }

  useEffect(() => {
    const ctx = board.current!.getContext('2d')!
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    function sync() { socket?.emit('sync') }
    function restore(lines: Stroke[]) {
      resetPointer()
      if (undone.current.length && JSON.stringify(lines) !== JSON.stringify(strokes.current)) {
        undone.current = []
        setCanRedo(false)
      }
      strokes.current = lines
      pointCount.current = lines.reduce((sum, line) => sum + line.points.length, 0)
      repaint(lines)
      updateStatus(lines.length)
      setReady(true)
    }
    function disconnect() {
      resetPointer()
      setReady(false)
    }
    if (!socket) {
      if (draftKey === undefined) return
      const saved = readDraft(draftKey)
      restore(saved)
      if (!restored.current) {
        restored.current = true
        notify.current?.(saved.slice())
      }
      function pause() {
        if (pointer.current && document.hidden) {
          flush()
          resetPointer()
        }
      }
      document.addEventListener('visibilitychange', pause)
      return () => {
        document.removeEventListener('visibilitychange', pause)
        if (pointer.current) saveDraft(draftKey, snapshot(strokes.current))
        resetPointer()
      }
    }
    socket.on('canvas', restore)
    socket.on('ink', apply)
    socket.on('disconnect', disconnect)
    socket.on('connect', sync)
    if (socket.connected) sync()
    return () => {
      resetPointer()
      socket.off('canvas', restore)
      socket.off('ink', apply)
      socket.off('disconnect', disconnect)
      socket.off('connect', sync)
    }
  }, [socket, active, draftKey, position])

  useLayoutEffect(() => {
    if (!socket && !editable && pointer.current) {
      flush()
      resetPointer()
    }
  }, [socket, editable])

  // Paint immediately on the phone and batch moves for the other screens.
  function flush() {
    window.clearTimeout(timer.current)
    timer.current = undefined
    if (draftKey !== undefined) {
      const copy = snapshot(strokes.current)
      saveDraft(draftKey, copy)
      notify.current?.(copy)
    } else if (queued.current.length && socket?.connected) {
      socket.emit('ink', { op: 'add', points: queued.current, position })
    }
    queued.current = []
  }

  function send(ink: Ink, replay = false) {
    if (!ready || !editable || socket?.connected === false || pointer.current !== null) return
    if (ink.op === 'undo') {
      const last = strokes.current.at(-1)
      if (!last) return
      undone.current.push(last)
    } else if (replay) undone.current.pop()
    else undone.current = []
    setCanRedo(undone.current.length > 0)
    apply(ink)
    if (socket && ink.op === 'start' && replay) {
      // Replay a long stroke through the existing validated ink events.
      const { points } = ink.stroke
      const { batch } = liveDrawingLimits
      socket.emit('ink', { op: 'start', stroke: { ...ink.stroke, points: points.slice(0, batch) }, position })
      for (let i = batch; i < points.length; i += batch) {
        socket.emit('ink', { op: 'add', points: points.slice(i, i + batch), position })
      }
    } else if (socket) socket.emit('ink', {...ink,position})
    else if (ink.op === 'start' && !replay) timer.current = window.setTimeout(flush, 250)
    else flush()
  }

  function redo() {
    const stroke = undone.current.at(-1)
    if (stroke) send({ op: 'start', stroke }, true)
  }

  function begin(event: PointerEvent<HTMLCanvasElement>) {
    if (!ready || !editable || socket?.connected === false || event.button !== 0) return
    // Ignore secondary fingers and large palm contacts. Give a stylus priority
    // if the side of the hand touched the board just before its tip.
    if (event.pointerType === 'touch' && (!event.isPrimary || Math.max(event.width, event.height) > 56 ||
      performance.now() - lastPen.current < 450)) return
    if (event.pointerType === 'pen' && pointer.current?.type === 'touch') {
      resetPointer()
      send({ op: 'undo' })
    }
    if (pointer.current || full(strokes.current.length) || (erasing && !strokes.current.length)) return
    setConfirming(false)
    event.currentTarget.setPointerCapture(event.pointerId)
    send({ op: 'start', stroke: {
      color: erasing ? white : color,
      size: (erasing ? [18, 34, 50] : [5, 11, 24])[weight],
      points: [point(event)],
    } })
    pointer.current = { id: event.pointerId, type: event.pointerType }
  }

  function move(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current?.id !== event.pointerId || !editable) return
    if (socket && pointCount.current >= liveDrawingLimits.points) return
    const p = point(event)
    const last = strokes.current.at(-1)?.points.at(-1)
    if (last && last[0] === p[0] && last[1] === p[1]) return
    apply({ op: 'add', points: [p] })
    if (!socket) {
      timer.current ??= window.setTimeout(flush, 250)
      return
    }
    queued.current.push(p)
    if (queued.current.length >= 24) flush()
    else timer.current ??= window.setTimeout(flush, 32)
  }

  function finish(event: PointerEvent<HTMLCanvasElement>) {
    if (pointer.current?.id !== event.pointerId) return
    if (pointer.current.type === 'pen') lastPen.current = performance.now()
    if (event.type === 'pointerup') move(event)
    flush()
    pointer.current = null
  }

  return (
    <div className="sketch-board">
      <canvas ref={board} width={1600} height={1000} data-editable={editable}
        aria-label={editable ? 'Draw here' : socket ? 'Live drawing' : 'Your drawing'}
        onPointerDown={begin} onPointerMove={move} onPointerUp={finish}
        onPointerCancel={finish} onLostPointerCapture={finish} />
      {(editable || !socket) && <fieldset className="sketch-tools" disabled={!editable} aria-label="Drawing tools">
        {status === 'full' && <p role="status">Canvas full. Undo or clear to keep drawing.</p>}
        <div className="sketch-colors">
          {palette.map(([name, value], i) => (
            <button type="button" key={value} title={name} aria-label={name}
              aria-pressed={color === value && !erasing}
              onClick={() => { setColor(value); setErasing(false); setConfirming(false) }}>
              <span style={{ backgroundColor: value }}>
                {color === value && !erasing && <Check size={18} strokeWidth={4}
                  color={i >= 2 && i <= 4 ? '#211735' : 'white'} />}
              </span>
            </button>
          ))}
        </div>
        {confirming ? (
          <div className="sketch-confirm" role="group" aria-label="Confirm clear"
            onKeyDown={e => { if (e.key === 'Escape') setConfirming(false) }}>
            <span>Clear drawing?</span>
            <button type="button" autoFocus onClick={() => setConfirming(false)}>Cancel</button>
            <button type="button" disabled={!ready}
              onClick={() => { send({ op: 'clear' }); setConfirming(false) }}>Clear</button>
          </div>
        ) : (
          <div className="sketch-actions">
            <div className="sketch-widths">
              {widths.map((name, i) => (
                <button type="button" key={name} title={name} aria-label={name}
                  aria-pressed={i === weight} onClick={() => setWeight(i)}>
                  <span style={{ width: 5 + 5 * i }} />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Eraser" title="Eraser"
              disabled={!ready || !hasInk} aria-pressed={erasing} onClick={() => setErasing(!erasing)}><Eraser /></button>
            <button type="button" aria-label="Undo" title="Undo"
              disabled={!ready || !hasInk} onClick={() => send({ op: 'undo' })}><Undo2 /></button>
            <button type="button" aria-label="Redo" title="Redo"
              disabled={!ready || !canRedo} onClick={redo}><Redo2 /></button>
            <button type="button" aria-label="Clear drawing" title="Clear drawing"
              disabled={!ready || !hasInk} onClick={() => setConfirming(true)}><Trash2 /></button>
          </div>
        )}
      </fieldset>}
    </div>
  )
}
