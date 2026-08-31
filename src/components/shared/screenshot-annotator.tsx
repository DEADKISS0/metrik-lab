'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Brush, Eraser, Undo2, Check, Trash2, Crop } from 'lucide-react'

export interface MarkedRegion {
  /** normalized 0..1 coords of the selected area */
  x: number
  y: number
  w: number
  h: number
}

interface Props {
  /** source screenshot data URL */
  src: string
  /** called with the final annotated data URL + the marked region (may be null) */
  onApply: (annotated: string, region: MarkedRegion | null) => void
  onCancel: () => void
}

/**
 * Lightweight screenshot annotator. Lets the user drag a red highlight box over
 * the captured image (and optional freehand red strokes) to pinpoint the bug.
 * Returns a flattened PNG that the artifact/admin can view directly — no runtime
 * renderer needed on the reader side.
 */
export function ScreenshotAnnotator({ src, onApply, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const [mode, setMode] = useState<'box' | 'pen' | 'crop'>('box')
  const [undoStack, setUndoStack] = useState<string[]>([])
  const [drawing, setDrawing] = useState(false)
  const [startPt, setStartPt] = useState<{ x: number; y: number } | null>(null)
  // last drawn rectangle (image coordinates) so 'crop' can slice to it
  const lastRect = useRef<{ x: number; y: number; w: number; h: number } | null>(null)

  // Load the base screenshot into the canvas once.
  useEffect(() => {
    const image = new window.Image()
    image.onload = () => {
      setImg(image)
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.drawImage(image, 0, 0)
      ctx.strokeStyle = 'rgba(239, 68, 68, 1)'
      ctx.lineWidth = Math.max(3, image.naturalWidth / 220)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
    }
    image.src = src
  }, [src])

  const pushUndo = useCallback(
    (canvas: HTMLCanvasElement) => {
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      setUndoStack((s) => [...s.slice(-19), canvas.toDataURL('image/png')])
      void ctx
    },
    []
  )

  const getPos = (e: { clientX: number; clientY: number }) => {
    const canvas = canvasRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !img) return
    e.preventDefault()
    pushUndo(canvas)
    const start = getPos(e)
    if (!start) return
    setDrawing(true)
    setStartPt(start)
    if (mode === 'pen') {
      ctx.beginPath()
      ctx.moveTo(start.x, start.y)
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !drawing) return
    const curr = getPos(e)
    if (!curr) return

    if (mode === 'pen') {
      ctx.lineTo(curr.x, curr.y)
      ctx.stroke()
      return
    }

    // box or crop mode: redraw frame from a fresh snapshot each move
    const base = img ? toDataURL(img) : src
    const snapshot = new window.Image()
    snapshot.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(snapshot, 0, 0)
      if (!startPt) return
      const rect = normalizeRect(startPt.x, startPt.y, curr.x, curr.y)
      lastRect.current = rect
      ctx.strokeStyle = mode === 'crop' ? 'rgba(59,130,246,1)' : 'rgba(239,68,68,1)'
      ctx.lineWidth = Math.max(3, canvas.width / 220)
      ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
      // translucent fill
      ctx.fillStyle = mode === 'crop' ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.15)'
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h)
    }
    snapshot.src = base
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (canvas && ctx && (mode === 'box' || mode === 'crop') && startPt) {
      const curr = getPos(e)
      if (curr) {
        const rect = normalizeRect(startPt.x, startPt.y, curr.x, curr.y)
        lastRect.current = rect
        ctx.strokeStyle = mode === 'crop' ? 'rgba(59,130,246,1)' : 'rgba(239,68,68,1)'
        ctx.lineWidth = Math.max(3, canvas.width / 220)
        ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
        ctx.fillStyle = mode === 'crop' ? 'rgba(59,130,246,0.15)' : 'rgba(239,68,68,0.15)'
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h)
      }
    }
    setDrawing(false)
    setStartPt(null)
  }

  const undo = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const prev = undoStack[undoStack.length - 1]
    if (!canvas || !ctx || !prev) return
    const snapshot = new window.Image()
    snapshot.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(snapshot, 0, 0)
      setUndoStack((s) => s.slice(0, -1))
    }
    snapshot.src = prev
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !img) return
    pushUndo(canvas)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0)
  }

  const done = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = lastRect.current
    if (mode === 'crop' && rect && rect.w > 4 && rect.h > 4) {
      // Slice the canvas down to the drawn region (the exact bug area).
      const cropCanvas = document.createElement('canvas')
      cropCanvas.width = Math.round(rect.w)
      cropCanvas.height = Math.round(rect.h)
      const cctx = cropCanvas.getContext('2d')
      if (!cctx) return
      cctx.drawImage(canvas, Math.round(rect.x), Math.round(rect.y), Math.round(rect.w), Math.round(rect.h), 0, 0, Math.round(rect.w), Math.round(rect.h))
      onApply(cropCanvas.toDataURL('image/png'), { x: rect.x, y: rect.y, w: rect.w, h: rect.h })
    } else {
      onApply(canvas.toDataURL('image/png'), null)
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border border-border/60 overflow-hidden">
          <button
            type="button"
            onClick={() => setMode('box')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
              mode === 'box' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted/40'
            )}
          >
            <Brush className="h-3.5 w-3.5" /> Resaltar área
          </button>
          <button
            type="button"
            onClick={() => setMode('pen')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
              mode === 'pen' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted/40'
            )}
          >
            <Eraser className="h-3.5 w-3.5" /> Dibujar
          </button>
          <button
            type="button"
            onClick={() => setMode('crop')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors',
              mode === 'crop' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted/40'
            )}
          >
            <Crop className="h-3.5 w-3.5" /> Recortar
          </button>
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted/40 disabled:opacity-30 disabled:pointer-events-none cursor-pointer"
            title="Deshacer último trazo"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={clear}
            className="p-1.5 rounded-md text-muted-foreground hover:bg-muted/40 cursor-pointer"
            title="Borrar todo el dibujo"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-border/60 bg-black/40 max-h-[46vh] overflow-y-auto">
        <canvas
          ref={canvasRef}
          className="w-full h-auto cursor-crosshair block touch-none"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/40 rounded-lg cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={done}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white rounded-lg bg-destructive hover:bg-destructive/90 cursor-pointer"
        >
          <Check className="h-3.5 w-3.5" /> Usar pantallazo
        </button>
      </div>
    </div>
  )
}

/** Re-encode a loaded image back to a data URL (base snapshot for box redraw). */
function toDataURL(img: HTMLImageElement): string {
  const c = document.createElement('canvas')
  c.width = img.naturalWidth
  c.height = img.naturalHeight
  c.getContext('2d')?.drawImage(img, 0, 0)
  return c.toDataURL('image/png')
}

/** Normalize two drag points into a top-left + width/height rectangle. */
function normalizeRect(x1: number, y1: number, x2: number, y2: number) {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1),
  }
}
