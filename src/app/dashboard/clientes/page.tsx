'use client'

import { useCallback, useMemo, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Cliente } from '@/lib/types'
import { formatCurrency, formatDate, getInitials, slugify, toLocalDateStr } from '@/lib/utils'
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
import { Users, Pencil, Trash2, DollarSign } from 'lucide-react'
import toast from 'react-hot-toast'

const DEFAULT_COLOR = '#8b5cf6'

const SWATCHES = ['#8b5cf6', '#ec4899', '#f59e0b', '#22c55e', '#0ea5e9', '#ef4444', '#14b8a6', '#6366f1']

type FormState = {
  nombre: string
  pago_mensual: string
  servicios: string
  color: string
  notas: string
  activo: boolean
}

const emptyForm: FormState = {
  nombre: '',
  pago_mensual: '',
  servicios: '',
  color: DEFAULT_COLOR,
  notas: '',
  activo: true,
}

export default function ClientesPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Cliente | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)

    const uid = user?.id

const fetcher = useCallback(async () => {
    if (!uid) return { clientes: [] as Cliente[], pagos: [] as { cliente_id: string; monto: number; fecha: string }[] }
    const [clientesRes, pagosRes] = await Promise.all([
      supabase.from('clientes').select('*').eq('owner_id', uid).order('nombre'),
      supabase.from('pagos').select('cliente_id, monto, fecha').eq('owner_id', uid).order('fecha', { ascending: false }),
    ])
    if (clientesRes.error) throw new Error(clientesRes.error.message)
    if (pagosRes.error) throw new Error(pagosRes.error.message)
    return { clientes: clientesRes.data ?? [], pagos: pagosRes.data ?? [] }
  }, [uid, supabase])

  const { data, loading, error, reload } = useFetch(fetcher, [user?.id])
  const clientes = data?.clientes ?? []

  // Latest payment per client (pagos are ordered by fecha desc)
  const ultimoPago = useMemo(() => {
    const map: Record<string, { monto: number; fecha: string }> = {}
    for (const p of data?.pagos ?? []) {
      if (!map[p.cliente_id]) map[p.cliente_id] = { monto: p.monto, fecha: p.fecha }
    }
    return map
  }, [data?.pagos])

  // Pago dialog state
  const [pagoOpen, setPagoOpen] = useState(false)
  const [pagoCliente, setPagoCliente] = useState<Cliente | null>(null)
  const [pagoForm, setPagoForm] = useState({ monto: '', fecha: toLocalDateStr(new Date()) })
  const [pagoSaving, setPagoSaving] = useState(false)

  const openPago = (cliente: Cliente) => {
    setPagoCliente(cliente)
    setPagoForm({ monto: '', fecha: toLocalDateStr(new Date()) })
    setPagoOpen(true)
  }

  const handlePagoSave = async () => {
    if (!user?.id || !pagoCliente) return
    const monto = Number(pagoForm.monto)
    if (!pagoForm.fecha) {
      toast.error(t.gastos.fechaRequerida)
      return
    }
    if (!monto || monto <= 0) {
      toast.error(t.gastos.montoInvalido)
      return
    }
    setPagoSaving(true)
    try {
      const { error: insertError } = await supabase.from('pagos').insert({
        owner_id: user.id,
        cliente_id: pagoCliente.id,
        monto,
        fecha: pagoForm.fecha,
      })
      if (insertError) throw insertError
      toast.success(t.clientes.pagoRegistrado)
      setPagoOpen(false)
      reload()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setPagoSaving(false)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (cliente: Cliente) => {
    setEditing(cliente)
    setForm({
      nombre: cliente.nombre,
      pago_mensual: String(cliente.pago_mensual),
      servicios: cliente.servicios.join(', '),
      color: cliente.color,
      notas: cliente.notas ?? '',
      activo: cliente.activo,
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!user?.id || !form.nombre.trim()) return
    const pagoMensual = Number(form.pago_mensual) || 0
    if (pagoMensual < 0) {
      toast.error(t.clientes.pagoInvalido)
      return
    }
    setSaving(true)
    try {
      const payload = {
        nombre: form.nombre.trim(),
        pago_mensual: pagoMensual,
        servicios: form.servicios.split(',').map((s) => s.trim()).filter(Boolean),
        color: form.color || DEFAULT_COLOR,
        notas: form.notas.trim() || null,
        activo: form.activo,
        slug: slugify(form.nombre),
      }

      if (editing) {
        const { error: updateError } = await supabase
          .from('clientes')
          .update(payload)
          .eq('id', editing.id)
        if (updateError) throw updateError
        toast.success(t.clientes.actualizado)
      } else {
        const { error: insertError } = await supabase
          .from('clientes')
          .insert({ ...payload, owner_id: user.id })
        if (insertError) throw insertError
        toast.success(t.clientes.creado)
      }
      setDialogOpen(false)
      reload()
    } catch (e) {
      const err = e as { code?: string; message?: string }
      if (err?.code === '23505') {
        toast.error(t.clientes.duplicado)
      } else {
        toast.error(err?.message || t.common.error)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (cliente: Cliente) => {
    if (!window.confirm(t.clientes.confirmarEliminar)) return
    const { error: deleteError } = await supabase.from('clientes').delete().eq('id', cliente.id)
    if (deleteError) {
      toast.error(deleteError.message)
      return
    }
    toast.success(t.clientes.eliminado)
    reload()
  }

  if (error) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center text-destructive">
        {error}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={t.clientes.titulo}
        subtitle={t.clientes.subtitulo}
        actionLabel={t.clientes.nuevoCliente}
        onAction={openCreate}
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : !clientes?.length ? (
        <EmptyState
          icon={Users}
          title={t.clientes.sinClientes}
          description={t.clientes.crearPrimerCliente}
          actionLabel={t.clientes.nuevoCliente}
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {clientes.map((cliente) => (
            <div
              key={cliente.id}
              className="glass-panel glass-panel-hover rounded-2xl p-4 group transition-all duration-200"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: cliente.color }}
                  >
                    {getInitials(cliente.nombre)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: cliente.color }}
                      />
                      <h3 className="font-semibold truncate">{cliente.nombre}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-0.5">
                      {formatCurrency(cliente.pago_mensual)}/mes
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cliente)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(cliente)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cliente.servicios.map((s) => (
                  <Badge key={s} variant="secondary" className="text-[10px]">
                    {s}
                  </Badge>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-border/40 flex items-center justify-between gap-2">
                <p className="text-[11px] text-muted-foreground truncate">
                  {ultimoPago[cliente.id]
                    ? `${t.clientes.ultimoPago}: ${formatDate(ultimoPago[cliente.id].fecha)}`
                    : t.clientes.sinPagos}
                </p>
                <Button variant="outline" size="sm" className="h-7 text-[11px] gap-1 shrink-0" onClick={() => openPago(cliente)}>
                  <DollarSign className="h-3 w-3" />
                  {t.clientes.registrarPago}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t.clientes.editarCliente : t.clientes.nuevoCliente}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="nombre">{t.clientes.nombre}</Label>
              <Input
                id="nombre"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className={!form.nombre.trim() ? 'border-destructive/50 focus-visible:ring-destructive/30' : ''}
              />
              {!form.nombre.trim() && (
                <p className="text-xs text-destructive">{t.clientes.nombreRequerido}</p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="pago">{t.clientes.pagoMensual}</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                  <Input id="pago" type="number" min="0" className="pl-7" value={form.pago_mensual} onChange={(e) => setForm({ ...form, pago_mensual: e.target.value })} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>{t.clientes.activo}</Label>
                <div className="flex h-10 items-center">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, activo: !form.activo })}
                    className={form.activo
                      ? 'inline-flex w-full items-center justify-center gap-2 rounded-xl border border-success/40 bg-success/10 px-3 py-2 text-sm font-medium text-success transition-all hover:ring-2 hover:ring-success/30 cursor-pointer'
                      : 'inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm font-medium text-muted-foreground transition-all hover:bg-muted/40 cursor-pointer'}
                  >
                    <span className={`h-2 w-2 rounded-full ${form.activo ? 'bg-success' : 'bg-muted-foreground'}`} />
                    {form.activo ? t.clientes.activo : t.clientes.inactivo}
                  </button>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="servicios">{t.clientes.servicios}</Label>
              <Input id="servicios" placeholder="Copywriting, Pauta, Edición" value={form.servicios} onChange={(e) => setForm({ ...form, servicios: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">{t.clientes.color}</Label>
              <div className="flex flex-wrap items-center gap-2">
                {SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    onClick={() => setForm({ ...form, color: c })}
                    className="h-8 w-8 rounded-full transition-transform hover:scale-110 cursor-pointer"
                    style={{ backgroundColor: c, outline: form.color === c ? '2px solid var(--ring)' : 'none', outlineOffset: 2 }}
                  />
                ))}
                <Input id="color" type="color" className="h-9 w-9 p-1 cursor-pointer" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notas">{t.clientes.notas}</Label>
              <Textarea id="notas" value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} rows={3} />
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

      <Dialog open={pagoOpen} onOpenChange={setPagoOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.clientes.registrarPago} — {pagoCliente?.nombre}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t.gastos.monto}</Label>
              <Input
                type="number"
                min="0"
                value={pagoForm.monto}
                onChange={(e) => setPagoForm({ ...pagoForm, monto: e.target.value })}
                placeholder="1.500.000"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.gastos.fecha}</Label>
              <Input
                type="date"
                value={pagoForm.fecha}
                onChange={(e) => setPagoForm({ ...pagoForm, fecha: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPagoOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handlePagoSave} disabled={pagoSaving}>
              {pagoSaving ? t.common.cargando : t.common.guardar}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
