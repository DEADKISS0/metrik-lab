'use client'

import { useCallback, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Cliente, ProyectoEstado, ProyectoPrioridad, ProyectoWithCliente } from '@/lib/types'
import { formatDate, formatCurrency } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { FolderKanban, Pencil, Trash2, CircleDollarSign, Clock } from 'lucide-react'
import toast from 'react-hot-toast'

const COLUMNAS: { id: ProyectoEstado; labelKey: 'pendiente' | 'enProgreso' | 'revision' | 'completado' }[] = [
  { id: 'pendiente', labelKey: 'pendiente' },
  { id: 'en_progreso', labelKey: 'enProgreso' },
  { id: 'revision', labelKey: 'revision' },
  { id: 'completado', labelKey: 'completado' },
]

const COLUMN_COLORS: Record<ProyectoEstado, string> = {
  pendiente: 'bg-muted-foreground',
  en_progreso: 'bg-primary',
  revision: 'bg-blue-500',
  completado: 'bg-success',
}

const PRIORIDAD_VARIANT: Record<ProyectoPrioridad, 'secondary' | 'default' | 'warning' | 'destructive'> = {
  baja: 'secondary',
  media: 'default',
  alta: 'warning',
  urgente: 'destructive',
}

type FormState = {
  titulo: string
  descripcion: string
  cliente_id: string
  estado: ProyectoEstado
  prioridad: ProyectoPrioridad
  fecha_inicio: string
  fecha_fin: string
  presupuesto: string
  horas_estimadas: string
  horas_reales: string
}

const emptyForm: FormState = {
  titulo: '',
  descripcion: '',
  cliente_id: '',
  estado: 'pendiente',
  prioridad: 'media',
  fecha_inicio: '',
  fecha_fin: '',
  presupuesto: '',
  horas_estimadas: '',
  horas_reales: '',
}

function numOrNull(v: string): number | null {
  if (!v.trim()) return null
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export default function ProyectosPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ProyectoWithCliente | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)

    const uid = user?.id

const fetcher = useCallback(async () => {
    if (!uid) return { proyectos: [] as ProyectoWithCliente[], clientes: [] as Cliente[] }

    const [proyectosRes, clientesRes] = await Promise.all([
      supabase
        .from('proyectos')
        .select('*, clientes(nombre, color)')
        .eq('owner_id', uid)
        .order('updated_at', { ascending: false }),
      supabase.from('clientes').select('*').eq('owner_id', uid).order('nombre'),
    ])

    if (proyectosRes.error) throw new Error(proyectosRes.error.message)
    if (clientesRes.error) throw new Error(clientesRes.error.message)

    return {
      proyectos: (proyectosRes.data ?? []) as ProyectoWithCliente[],
      clientes: clientesRes.data ?? [],
    }
  }, [uid, supabase])

  const { data, loading, error, reload } = useFetch(fetcher, [user?.id])
  const proyectos = data?.proyectos ?? []
  const clientes = data?.clientes ?? []

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (proyecto: ProyectoWithCliente) => {
    setEditing(proyecto)
    setForm({
      titulo: proyecto.titulo,
      descripcion: proyecto.descripcion ?? '',
      cliente_id: proyecto.cliente_id ?? '',
      estado: proyecto.estado,
      prioridad: proyecto.prioridad,
      fecha_inicio: proyecto.fecha_inicio ?? '',
      fecha_fin: proyecto.fecha_fin ?? '',
      presupuesto: proyecto.presupuesto != null ? String(proyecto.presupuesto) : '',
      horas_estimadas: proyecto.horas_estimadas != null ? String(proyecto.horas_estimadas) : '',
      horas_reales: proyecto.horas_reales != null ? String(proyecto.horas_reales) : '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!user?.id || !form.titulo.trim()) return
    if (form.fecha_inicio && form.fecha_fin && form.fecha_fin < form.fecha_inicio) {
      toast.error(t.proyectos.fechasInvalidas)
      return
    }
    const presupuesto = numOrNull(form.presupuesto)
    const horas_estimadas = numOrNull(form.horas_estimadas)
    const horas_reales = numOrNull(form.horas_reales)
    if (presupuesto === null && form.presupuesto.trim() && form.presupuesto.trim() !== '') {
      toast.error(t.proyectos.presupuestoInvalido)
      return
    }
    setSaving(true)
    try {
      const payload = {
        titulo: form.titulo.trim(),
        descripcion: form.descripcion.trim() || null,
        cliente_id: form.cliente_id || null,
        estado: form.estado,
        prioridad: form.prioridad,
        fecha_inicio: form.fecha_inicio || null,
        fecha_fin: form.fecha_fin || null,
        presupuesto,
        horas_estimadas,
        horas_reales,
      }

      if (editing) {
        const { error: updateError } = await supabase.from('proyectos').update(payload).eq('id', editing.id)
        if (updateError) throw updateError
        toast.success(t.common.exito)
      } else {
        const { error: insertError } = await supabase.from('proyectos').insert({ ...payload, owner_id: user.id })
        if (insertError) throw insertError
        toast.success(t.common.exito)
      }
      setDialogOpen(false)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (proyecto: ProyectoWithCliente) => {
    if (!window.confirm(t.proyectos.confirmarEliminar)) return
    const { error: deleteError } = await supabase.from('proyectos').delete().eq('id', proyecto.id)
    if (deleteError) {
      toast.error(deleteError.message)
      return
    }
    toast.success(t.common.exito)
    reload()
  }

  const handleEstadoChange = async (id: string, estado: ProyectoEstado) => {
    const { error: updateError } = await supabase.from('proyectos').update({ estado }).eq('id', id)
    if (updateError) {
      toast.error(updateError.message)
      return
    }
    reload()
  }

  const estadoLabel = (estado: ProyectoEstado) => {
    const map: Record<ProyectoEstado, string> = {
      pendiente: t.proyectos.pendiente,
      en_progreso: t.proyectos.enProgreso,
      revision: t.proyectos.revision,
      completado: t.proyectos.completado,
    }
    return map[estado]
  }

  const prioridadLabel = (prioridad: ProyectoPrioridad) => {
    const map: Record<ProyectoPrioridad, string> = {
      baja: t.proyectos.baja,
      media: t.proyectos.media,
      alta: t.proyectos.alta,
      urgente: t.proyectos.urgente,
    }
    return map[prioridad]
  }

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={t.proyectos.titulo}
        subtitle={t.proyectos.subtitulo}
        actionLabel={t.proyectos.nuevoProyecto}
        onAction={openCreate}
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : !proyectos.length ? (
        <EmptyState
          icon={FolderKanban}
          title={t.proyectos.sinProyectos}
          description={t.proyectos.crearPrimerProyecto}
          actionLabel={t.proyectos.nuevoProyecto}
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {COLUMNAS.map((col) => {
            const columnProjects = proyectos.filter((p) => p.estado === col.id)
            return (
              <div key={col.id} className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <div className={`h-2.5 w-2.5 rounded-full ${COLUMN_COLORS[col.id]}`} />
                  <h3 className="text-sm font-semibold">{t.proyectos[col.labelKey]}</h3>
                  <span className="text-xs text-muted-foreground font-mono">({columnProjects.length})</span>
                </div>
                <div className="space-y-2 min-h-[200px] rounded-2xl glass-panel p-2">
                  {columnProjects.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-8">{t.common.sinResultados}</p>
                  ) : (
                    columnProjects.map((proyecto) => {
                      const est = numOrNull(String(proyecto.horas_estimadas ?? '')) ?? 0
                      const real = numOrNull(String(proyecto.horas_reales ?? '')) ?? 0
                      const progreso = proyecto.estado === 'completado' ? 100 : est > 0 ? Math.min(100, Math.round((real / est) * 100)) : 0
                      return (
                      <div key={proyecto.id} className="glass-panel rounded-xl p-3 group hover:ring-1 hover:ring-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-200">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium truncate">{proyecto.titulo}</p>
                            {proyecto.clientes && (
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: proyecto.clientes.color }} />
                                <p className="text-xs text-muted-foreground truncate">{proyecto.clientes.nombre}</p>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(proyecto)}>
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleDelete(proyecto)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant={PRIORIDAD_VARIANT[proyecto.prioridad]} className="text-[10px]">
                            {prioridadLabel(proyecto.prioridad)}
                          </Badge>
                          {proyecto.fecha_fin && (
                            <span className="text-[10px] text-muted-foreground font-mono">{formatDate(proyecto.fecha_fin)}</span>
                          )}
                          {proyecto.presupuesto != null && (
                            <span className="ml-auto flex items-center gap-1 text-[10px] font-mono text-muted-foreground">
                              <CircleDollarSign className="h-3 w-3" />
                              {formatCurrency(proyecto.presupuesto)}
                            </span>
                          )}
                        </div>
                        {est > 0 && (
                          <div className="mb-2 flex items-center gap-2">
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted/40">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500"
                                style={{ width: `${progreso}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-mono text-muted-foreground">{progreso}%</span>
                          </div>
                        )}
                        <Select value={proyecto.estado} onValueChange={(v) => handleEstadoChange(proyecto.id, v as ProyectoEstado)}>
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {COLUMNAS.map((c) => (
                              <SelectItem key={c.id} value={c.id}>{estadoLabel(c.id)}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      )
                    })
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? t.proyectos.editarProyecto : t.proyectos.nuevoProyecto}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2 max-h-[60vh] overflow-y-auto">
            <div className="space-y-2">
              <Label>{t.proyectos.titulo_label}</Label>
              <Input
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                className={form.titulo.trim() ? (editing ? '' : '') : 'border-destructive/50 focus-visible:ring-destructive/30'}
              />
              {!form.titulo.trim() && (
                <p className="text-xs text-destructive">{t.proyectos.tituloRequerido}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t.proyectos.descripcion}</Label>
              <Textarea value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} rows={2} />
            </div>
            <div className="space-y-2">
              <Label>{t.proyectos.cliente}</Label>
              <Select value={form.cliente_id || 'none'} onValueChange={(v) => setForm({ ...form, cliente_id: v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder={t.proyectos.sinCliente} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t.proyectos.sinCliente}</SelectItem>
                  {clientes.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.proyectos.estado}</Label>
                <Select value={form.estado} onValueChange={(v) => setForm({ ...form, estado: v as ProyectoEstado })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COLUMNAS.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{t.proyectos[c.labelKey]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.proyectos.prioridad}</Label>
                <Select value={form.prioridad} onValueChange={(v) => setForm({ ...form, prioridad: v as ProyectoPrioridad })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="baja">{t.proyectos.baja}</SelectItem>
                    <SelectItem value="media">{t.proyectos.media}</SelectItem>
                    <SelectItem value="alta">{t.proyectos.alta}</SelectItem>
                    <SelectItem value="urgente">{t.proyectos.urgente}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.proyectos.fechaInicio}</Label>
                <Input type="date" value={form.fecha_inicio} onChange={(e) => setForm({ ...form, fecha_inicio: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t.proyectos.fechaFin}</Label>
                <Input type="date" value={form.fecha_fin} onChange={(e) => setForm({ ...form, fecha_fin: e.target.value })} />
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-border/50 bg-muted/20 p-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <CircleDollarSign className="h-4 w-4 text-primary" />
                {t.proyectos.presupuestoSeccion}
              </p>
              <div className="space-y-2">
                <Label>{t.proyectos.presupuesto}</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={form.presupuesto}
                    onChange={(e) => setForm({ ...form, presupuesto: e.target.value })}
                    className="pl-7"
                    placeholder="0.00"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t.proyectos.horasEstimadas}</Label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={form.horas_estimadas}
                      onChange={(e) => setForm({ ...form, horas_estimadas: e.target.value })}
                      className="pl-9"
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t.proyectos.horasReales}</Label>
                  <div className="relative">
                    <Clock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      value={form.horas_reales}
                      onChange={(e) => setForm({ ...form, horas_reales: e.target.value })}
                      className="pl-9"
                      placeholder="0"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleSave} disabled={saving || !form.titulo.trim()}>
              {saving ? t.common.cargando : editing ? t.common.guardar : t.common.crear}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
