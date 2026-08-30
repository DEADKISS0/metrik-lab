'use client'

import { useState } from 'react'
import { toPng } from 'html-to-image'
import Image from 'next/image'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Bug, Loader2, Camera, CameraOff } from 'lucide-react'
import toast from 'react-hot-toast'

async function captureScreenshot(fullPage: boolean): Promise<string | null> {
  try {
    const target = fullPage
      ? document.documentElement
      : (document.querySelector('main') as HTMLElement | null) ?? document.body
    const dataUrl = await toPng(target, {
      pixelRatio: 1.5,
      quality: 0.85,
      backgroundColor: '#0b0a10',
      filter: (node) => {
        // avoid capturing the dialog itself / the floating button
        if (node instanceof HTMLElement) {
          if (node.getAttribute('data-radix-dialog-content') !== null) return false
          if (node.classList.contains('fixed') && node.textContent?.includes('Reportar')) return false
        }
        return true
      },
    })
    return dataUrl
  } catch {
    return null
  }
}

export function BugReportButton() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  const [includeShot, setIncludeShot] = useState(true)
  const [fullPage, setFullPage] = useState(false)
  const [shotPreview, setShotPreview] = useState<string | null>(null)
  const [capturing, setCapturing] = useState(false)
  const [sending, setSending] = useState(false)

  const handleCapture = async () => {
    setCapturing(true)
    const shot = await captureScreenshot(fullPage)
    setShotPreview(shot)
    setCapturing(false)
    if (!shot) toast.error(t.common.error)
  }

  const handleSubmit = async () => {
    if (!user?.id || !descripcion.trim()) return
    setSending(true)
    try {
      let screenshot: string | null = null
      if (includeShot) {
        screenshot = shotPreview ?? (await captureScreenshot(fullPage))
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
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-fuchsia-600 text-white text-sm font-medium px-4 py-2.5 shadow-lg shadow-primary/30 hover:opacity-95 active:scale-95 transition-all cursor-pointer"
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
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-primary" />
                  <label className="text-sm font-medium flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeShot}
                      onChange={(e) => setIncludeShot(e.target.checked)}
                      className="accent-[var(--primary)]"
                    />
                    Pantallazo del apartado
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => setFullPage(!fullPage)}
                  className="text-xs text-muted-foreground hover:text-foreground cursor-pointer underline underline-offset-2"
                >
                  {fullPage ? 'Pantalla completa' : 'Solo contenido'}
                </button>
              </div>
              {includeShot && (
                <>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={handleCapture}
                      disabled={capturing}
                    >
                      {capturing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
                      {shotPreview ? 'Volver a capturar' : 'Capturar pantallazo'}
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
