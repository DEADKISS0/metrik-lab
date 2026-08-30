'use client'

import { useCallback, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Colaborador, Invitacion } from '@/lib/types'
import { formatCurrency, formatDate, getInitials } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { UserCog, Pencil, Trash2, Mail, X } from 'lucide-react'
import toast from 'react-hot-toast'

type FormState = {
  nombre: string
  rol: string
  tarifa: string
  tipo_tarifa: string
  email: string
  notas: string
}

const emptyForm: FormState = {
  nombre: '',
  rol: '',
  tarifa: '',
  tipo_tarifa: '',
  email: '',
  notas: '',
}

export default function EquipoPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Colaborador | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)

    const uid = user?.id

const fetcher = useCallback(async () => {
    if (!uid) return { colaboradores: [] as Colaborador[], invitaciones: [] as Invitacion[] }
    const [colsRes, invsRes] = await Promise.all([
      supabase.from('colaboradores').select('*').eq('owner_id', uid).order('nombre'),
      supabase.from('invitaciones').select('*').eq('owner_id', uid).eq('aceptada', false).order('created_at', { ascending: false }),
    ])
    if (colsRes.error) throw new Error(colsRes.error.message)
    if (invsRes.error) throw new Error(invsRes.error.message)
    return { colaboradores: colsRes.data ?? [], invitaciones: invsRes.data ?? [] }
  }, [uid, supabase])

  const { data, loading, error, reload } = useFetch(fetcher, [user?.id])
  const colaboradores = data?.colaboradores ?? []
  const invitaciones = data?.invitaciones ?? []

  // Invitación state
  const [invOpen, setInvOpen] = useState(false)
  const [invForm, setInvForm] = useState({ email: '', rol: 'colaborador' })
  const [invSaving, setInvSaving] = useState(false)

  const openInvite = () => {
    setInvForm({ email: '', rol: 'colaborador' })
    setInvOpen(true)
  }

  const handleInviteSave = async () => {
    if (!user?.id) return
    const email = invForm.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error(t.equipo.emailInvalido)
      return
    }
    setInvSaving(true)
    try {
      const { error: insertError } = await supabase.from('invitaciones').insert({
        owner_id: user.id,
        email,
        rol: invForm.rol.trim() || 'colaborador',
      })
      if (insertError) throw insertError
      toast.success(t.equipo.invitacionEnviada)
      setInvOpen(false)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setInvSaving(false)
    }
  }

  const handleInviteCancel = async (inv: Invitacion) => {
    const { error: deleteError } = await supabase.from('invitaciones').delete().eq('id', inv.id)
    if (deleteError) {
      toast.error(deleteError.message)
      return
    }
    reload()
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (col: Colaborador) => {
    setEditing(col)
    setForm({
      nombre: col.nombre,
      rol: col.rol ?? '',
      tarifa: col.tarifa != null ? String(col.tarifa) : '',
      tipo_tarifa: col.tipo_tarifa ?? '',
      email: col.email ?? '',
      notas: col.notas ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!user?.id || !form.nombre.trim()) return
    setSaving(true)
    try {
      const payload = {
        nombre: form.nombre.trim(),
        rol: form.rol.trim() || null,
        tarifa: form.tarifa ? Number(form.tarifa) : null,
        tipo_tarifa: form.tipo_tarifa || null,
        email: form.email.trim() || null,
        notas: form.notas.trim() || null,
      }

      if (editing) {
        const { error: updateError } = await supabase.from('colaboradores').update(payload).eq('id', editing.id)
        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase.from('colaboradores').insert({ ...payload, owner_id: user.id })
        if (insertError) throw insertError
      }
      toast.success(t.common.exito)
      setDialogOpen(false)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (col: Colaborador) => {
    if (!window.confirm(t.equipo.confirmarEliminar)) return
    const { error: deleteError } = await supabase.from('colaboradores').delete().eq('id', col.id)
    if (deleteError) {
      toast.error(deleteError.message)
      return
    }
    reload()
  }

  const tipoTarifaLabel = (tipo: string | null) => {
    if (tipo === 'por_video') return t.equipo.porVideo
    if (tipo === 'por_sesion') return t.equipo.porSesion
    if (tipo === 'fijo') return t.equipo.fijo
    return tipo
  }

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={t.equipo.titulo}
        subtitle={t.equipo.subtitulo}
        actionLabel={t.equipo.nuevoColaborador}
        onAction={openCreate}
      >
        <Button variant="outline" className="gap-2" onClick={openInvite}>
          <Mail className="h-4 w-4" />
          {t.equipo.invitar}
        </Button>
      </PageHeader>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : !colaboradores?.length ? (
        <EmptyState
          icon={UserCog}
          title={t.equipo.sinColaboradores}
          description={t.equipo.crearPrimerColaborador}
          actionLabel={t.equipo.nuevoColaborador}
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {colaboradores.map((col) => (
            <div key={col.id} className="glass-panel glass-panel-hover rounded-2xl p-5 group transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold shrink-0">
                    {getInitials(col.nombre)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold truncate">{col.nombre}</h3>
                    {col.rol && <p className="text-xs text-muted-foreground truncate">{col.rol}</p>}
                    {col.email && <p className="text-xs text-muted-foreground truncate">{col.email}</p>}
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(col)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(col)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {col.tarifa != null && (
                <div className="flex items-center justify-between p-2 rounded-xl bg-muted/30 mt-4">
                  <span className="text-xs text-muted-foreground">{tipoTarifaLabel(col.tipo_tarifa)}</span>
                  <span className="text-sm font-mono font-semibold">{formatCurrency(col.tarifa)}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {invitaciones.length > 0 && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-border/50 flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            <h2 className="text-lg font-semibold">{t.equipo.invitacionesPendientes}</h2>
            <span className="text-xs text-muted-foreground ml-auto">{invitaciones.length}</span>
          </div>
          <div className="divide-y divide-border/40">
            {invitaciones.map((inv) => {
              const expirada = new Date(inv.expires_at) < new Date()
              return (
                <div key={inv.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{inv.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {inv.rol}
                      {' · '}
                      {expirada ? t.equipo.expirada : `${t.equipo.expira}: ${formatDate(inv.expires_at)}`}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive shrink-0"
                    title={t.equipo.cancelarInvitacion}
                    onClick={() => handleInviteCancel(inv)}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t.equipo.editarColaborador : t.equipo.nuevoColaborador}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t.equipo.nombre}</Label>
              <Input value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{t.equipo.rol}</Label>
              <Input value={form.rol} onChange={(e) => setForm({ ...form, rol: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>{t.equipo.email}</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.equipo.tarifa}</Label>
                <Input type="number" value={form.tarifa} onChange={(e) => setForm({ ...form, tarifa: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t.equipo.tipoTarifa}</Label>
                <Select value={form.tipo_tarifa || 'none'} onValueChange={(v) => setForm({ ...form, tipo_tarifa: v === 'none' ? '' : v })}>
                  <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    <SelectItem value="por_video">{t.equipo.porVideo}</SelectItem>
                    <SelectItem value="por_sesion">{t.equipo.porSesion}</SelectItem>
                    <SelectItem value="fijo">{t.equipo.fijo}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t.equipo.notas}</Label>
              <Textarea value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleSave} disabled={saving || !form.nombre.trim()}>
              {saving ? t.common.cargando : editing ? t.common.guardar : t.common.crear}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={invOpen} onOpenChange={setInvOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.equipo.invitar}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t.equipo.email}</Label>
              <Input
                type="email"
                value={invForm.email}
                onChange={(e) => setInvForm({ ...invForm, email: e.target.value })}
                placeholder="colaborador@estudio.com"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.equipo.rol}</Label>
              <Input
                value={invForm.rol}
                onChange={(e) => setInvForm({ ...invForm, rol: e.target.value })}
                placeholder="Editor, Productor, Community…"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInvOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleInviteSave} disabled={invSaving}>
              {invSaving ? t.common.cargando : t.equipo.invitar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
