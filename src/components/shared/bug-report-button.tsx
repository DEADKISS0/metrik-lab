'use client'

import { useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Bug, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'

export function BugReportButton() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const [open, setOpen] = useState(false)
  const [descripcion, setDescripcion] = useState('')
  const [sending, setSending] = useState(false)

  const handleSubmit = async () => {
    if (!user?.id || !descripcion.trim()) return
    setSending(true)
    try {
      const { error } = await supabase.from('bug_reports').insert({
        owner_id: user.id,
        descripcion: descripcion.trim(),
        url: typeof window !== 'undefined' ? window.location.pathname : null,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 200) : null,
      })
      if (error) throw error
      toast.success(t.bugs.reportado)
      setOpen(false)
      setDescripcion('')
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.bugs.reportar}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">{t.bugs.descripcion}</label>
              <Textarea
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                rows={5}
                placeholder={t.bugs.placeholder}
                autoFocus
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {user?.email} · {typeof window !== 'undefined' ? window.location.pathname : ''}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleSubmit} disabled={sending || !descripcion.trim()}>
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : t.bugs.enviar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
