'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Bug, Loader2, Camera, CameraOff, MonitorCheck } from 'lucide-react'
import toast from 'react-hot-toast'

/**
 * Capture a real screenshot using the browser's Screen Capture API.
 * The user picks the exact window/tab where the bug lives (native chooser),
 * so the shot is 100% faithful to what they see — unlike html-to-image,
 * which fails on modern CSS (gradients, backdrop-blur, clip-path, webfonts).
 */
async function captureScreenShot(): Promise<string | null> {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error('Tu navegador no soporta captura de pantalla. Usa Chrome, Edge o Firefox.')
  }
  let stream: MediaStream | null = null
  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 30 },
      audio: false,
    })
  } catch {
    // user cancelled the native picker
    return null
  }

  if (!stream) return null

  const video = document.createElement('video')
  video.srcObject = stream
  await video.play()

  // let the first frame render
  await new Promise((r) => setTimeout(r, 350))

  const track = stream.getVideoTracks()[0]
  const settings = track?.getSettings()
  const width = settings?.width || video.videoWidth || 1920
  const height = settings?.height || video.videoHeight || 1080

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    video.srcObject = null
    track?.stop()
    return null
  }
  ctx.drawImage(video, 0, 0, width, height)

  // stop the source now that we have the frame
  track?.stop()
  video.srcObject = null

  const dataUrl = canvas.toDataURL('image/png')
  // trim huge canvases to keep DB row light
  return width * height > 2_500_000 ? compressDataUrl(dataUrl) : dataUrl
}

/** Downscale an oversized PNG via a temp canvas to avoid bloated DB rows. */
function compressDataUrl(dataUrl: string, maxEdge = 1280): Promise<string> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      const scale = Math.min(1, maxEdge / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d')?.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

export function BugReportButton() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  const [includeShot, setIncludeShot] = useState(true)
  const [shotPreview, setShotPreview] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [sending, setSending] = useState(false)

  const handleCapture = async () => {
    setCapturing(true)
    try {
      const shot = await captureScreenShot()
      if (shot) {
        setShotPreview(shot)
      } else {
        toast('Captura cancelada') // user closed the picker
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setCapturing(false)
    }
  }

  const handleSubmit = async () => {
    if (!user?.id || !descripcion.trim()) return
    setSending(true)
    try {
      let screenshot: string | null = null
      if (includeShot) {
        screenshot = shotPreview
      }
      const { error } = await supabase.from('bug_reports').insert({
        owner_id: user.id,
        descripcion: descripcion.trim(),
        url: typeof window !== 'undefined' ? window.location.pathname : null,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : null,
        screenshot,
      })
      if (error) {
        // Tabla no creada todavía — guía clara en vez de error crudo
        if (typeof error.message === 'string' && error.message.includes('bug_reports')) {
          toast.error('Ejecuta supabase/apply-fixes.sql en Supabase para activar los reportes')
        } else {
          toast.error(error.message)
        }
        return
      }
      toast.success(t.bugs.reportado)
      setOpen(false)
      setDescripcion('')
      setShotPreview(null)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary/80 text-white text-sm font-medium px-4 py-2.5 shadow-lg shadow-primary/30 hover:opacity-95 active:scale-95 transition-all cursor-pointer"
        aria-label={t.bugs.reportar}
        title={t.bugs.reportar}
      >
        <Bug className="h-4 w-4" />
        <span className="hidden sm:inline">{t.bugs.reportar}</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{t.bugs.reportar}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t.bugs.descripcion}</label>
              <Textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={4}
                placeholder={t.bugs.placeholder}
                autoFocus
              />
            </div>

            {/* Screenshot controls */}
            <div className="rounded-xl border border-border/50 bg-muted/20 p-3 space-y-2">
              <div className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-primary" />
                <label className="text-sm font-medium flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeShot}
                    onChange={(e) => setIncludeShot(e.target.checked)}
                    className="accent-[var(--primary)]"
                  />
                  Añadir pantallazo
                </label>
              </div>
              {includeShot && (
                <>
                  <p className="text-xs text-muted-foreground">
                    Al pulsar el botón, elige con el selector del navegador la ventana o pestaña donde
                    aparece el error para capturarla tal cual.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={handleCapture}
                      disabled={capturing}
                    >
                      {capturing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MonitorCheck className="h-3.5 w-3.5" />}
                      {shotPreview ? 'Volver a capturar' : 'Capturar pantalla / pestaña'}
                    </Button>
                    {shotPreview && (
                      <button
                        type="button"
                        onClick={() => setShotPreview(null)}
                        className="text-xs text-destructive hover:underline cursor-pointer inline-flex items-center gap-1"
                      >
                        <CameraOff className="h-3.5 w-3.5" /> Quitar
                      </button>
                    )}
                  </div>
                  {shotPreview && (
                    <Image
                      src={shotPreview}
                      alt="Pantallazo del bug"
                      width={512}
                      height={288}
                      unoptimized
                      className="rounded-lg border border-border/50 w-full max-h-48 object-cover object-top bg-black/30"
                    />
                  )}
                </>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              {user?.email} · {typeof window !== 'undefined' ? window.location.pathname : ''}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleSubmit} disabled={sending || !descripcion.trim()} className="gap-2">
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : t.bugs.enviar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
