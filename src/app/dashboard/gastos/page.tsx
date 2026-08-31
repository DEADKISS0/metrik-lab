'use client'

import { useCallback, useMemo, useState } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Cliente, Colaborador, GastoCategoria, GastoWithRelations } from '@/lib/types'
import { formatCurrency, formatDate, toLocalDateStr } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { StatCard } from '@/components/shared/stat-card'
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
import { Receipt, Download, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

const CATEGORIAS: GastoCategoria[] = ['produccion', 'pauta', 'herramientas', 'viaticos', 'otro']

const CATEGORIA_VARIANT: Record<string, 'default' | 'secondary' | 'warning' | 'destructive' | 'outline'> = {
  produccion: 'default',
  pauta: 'secondary',
  herramientas: 'warning',
  viaticos: 'destructive',
  otro: 'outline',
}

type FormState = {
  concepto: string
  monto: string
  categoria: GastoCategoria
  cliente_id: string
  colaborador_id: string
  fecha: string
  notas: string
}

const emptyForm = (): FormState => ({
  concepto: '',
  monto: '',
  categoria: 'produccion',
  cliente_id: '',
  colaborador_id: '',
  fecha: toLocalDateStr(new Date()),
  notas: '',
})

function exportGastosCSV(gastos: GastoWithRelations[]) {
  const headers = ['Concepto', 'Monto', 'Categoria', 'Cliente', 'Colaborador', 'Fecha', 'Notas']
  const rows = gastos.map((g) => [
    `"${g.concepto.replace(/"/g, '""')}"`,
    g.monto,
    g.categoria ?? 'otro',
    g.clientes?.nombre ?? '',
    g.colaboradores?.nombre ?? '',
    g.fecha,
    `"${(g.notas ?? '').replace(/"/g, '""')}"`,
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `gastos-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function GastosPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<GastoWithRelations | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm())
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

    const uid = user?.id

const fetcher = useCallback(async () => {
    if (!uid) return { gastos: [] as GastoWithRelations[], clientes: [] as Cliente[], colaboradores: [] as Colaborador[] }

    const [gastosRes, clientesRes, colaboradoresRes] = await Promise.all([
      supabase
        .from('gastos')
        .select('*, clientes(nombre), colaboradores(nombre)')
        .eq('owner_id', uid)
        .order('fecha', { ascending: false }),
      supabase.from('clientes').select('*').eq('owner_id', uid).order('nombre'),
      supabase.from('colaboradores').select('*').eq('owner_id', uid).order('nombre'),
    ])

    if (gastosRes.error) throw new Error(gastosRes.error.message)
    if (clientesRes.error) throw new Error(clientesRes.error.message)
    if (colaboradoresRes.error) throw new Error(colaboradoresRes.error.message)

    return {
      gastos: (gastosRes.data ?? []) as GastoWithRelations[],
      clientes: clientesRes.data ?? [],
      colaboradores: colaboradoresRes.data ?? [],
    }
  }, [uid, supabase])

  const { data, loading, error, reload } = useFetch(fetcher, [user?.id])
  // Memoize the derived arrays so their reference is stable across renders,
  // avoiding redundant recalculation of the useMemos below that depend on them.
  const gastos = useMemo(() => data?.gastos ?? [], [data])
  const clientes = data?.clientes ?? []
  const colaboradores = data?.colaboradores ?? []

  const totalGastos = useMemo(() => gastos.reduce((sum, g) => sum + g.monto, 0), [gastos])
  const porCategoria = useMemo(() => {
    return gastos.reduce((acc, g) => {
      const cat = g.categoria ?? 'otro'
      acc[cat] = (acc[cat] || 0) + g.monto
      return acc
    }, {} as Record<string, number>)
  }, [gastos])

  const categoriaLabel = (cat: string) => {
    const key = cat as keyof typeof t.gastos
    return t.gastos[key] ?? cat
  }

  const openCreate = () => {
    setEditing(null)
    setForm(emptyForm())
    setDialogOpen(true)
  }

  const openEdit = (gasto: GastoWithRelations) => {
    setEditing(gasto)
    setForm({
      concepto: gasto.concepto,
      monto: String(gasto.monto),
      categoria: (gasto.categoria ?? 'otro') as GastoCategoria,
      cliente_id: gasto.cliente_id ?? '',
      colaborador_id: gasto.colaborador_id ?? '',
      fecha: gasto.fecha,
      notas: gasto.notas ?? '',
    })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!user?.id || !form.concepto.trim()) return
    const monto = Number(form.monto)
    if (!form.fecha) {
      toast.error(t.gastos.fechaRequerida)
      return
    }
    if (!monto || monto <= 0) {
      toast.error(t.gastos.montoInvalido)
      return
    }
    setSaving(true)
    try {
      const payload = {
        concepto: form.concepto.trim(),
        monto,
        categoria: form.categoria,
        cliente_id: form.cliente_id || null,
        colaborador_id: form.colaborador_id || null,
        fecha: form.fecha,
        notas: form.notas.trim() || null,
      }

      if (editing) {
        const { error: updateError } = await supabase.from('gastos').update(payload).eq('id', editing.id)
        if (updateError) throw updateError
      } else {
        const { error: insertError } = await supabase.from('gastos').insert({ ...payload, owner_id: user.id })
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

  const handleDelete = async (gasto: GastoWithRelations) => {
    if (deleting) return
    if (!window.confirm(t.gastos.confirmarEliminar)) return
    setDeleting(true)
    try {
      const { error: deleteError } = await supabase.from('gastos').delete().eq('id', gasto.id)
      if (deleteError) {
        toast.error(deleteError.message)
        return
      }
      toast.success(t.gastos.eliminado)
      reload()
    } finally {
      setDeleting(false)
    }
  }

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={t.gastos.titulo} subtitle={t.gastos.subtitulo}>
        <Button variant="outline" className="gap-2" onClick={() => exportGastosCSV(gastos)} disabled={!gastos.length}>
          <Download className="h-4 w-4" />
          {t.gastos.exportar}
        </Button>
        <Button className="gap-2" onClick={openCreate}>
          {t.gastos.nuevoGasto}
        </Button>
      </PageHeader>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title={t.gastos.totalGastos}
            value={formatCurrency(totalGastos)}
            icon={Receipt}
            iconClassName="bg-destructive/15 [&_svg]:text-destructive"
          />
          {Object.entries(porCategoria).slice(0, 3).map(([cat, amount]) => (
            <StatCard key={cat} title={categoriaLabel(cat)} value={formatCurrency(amount)} icon={Receipt} />
          ))}
        </div>
      )}

      {loading ? (
        <Skeleton className="h-96" />
      ) : !gastos.length ? (
        <EmptyState
          icon={Receipt}
          title={t.gastos.sinGastos}
          description={t.gastos.crearPrimerGasto}
          actionLabel={t.gastos.nuevoGasto}
          onAction={openCreate}
        />
      ) : (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.concepto}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.categoria}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.cliente}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.common.collaborators}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.fecha}</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">{t.gastos.monto}</th>
                  <th className="p-4 w-20" />
                </tr>
              </thead>
              <tbody>
                {gastos.map((gasto) => (
                  <tr key={gasto.id} className="border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                    <td className="p-4 text-sm font-medium">{gasto.concepto}</td>
                    <td className="p-4">
                      <Badge variant={CATEGORIA_VARIANT[gasto.categoria ?? 'otro'] ?? 'outline'} className="text-[10px]">
                        {categoriaLabel(gasto.categoria ?? 'otro')}
                      </Badge>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">{gasto.clientes?.nombre ?? '—'}</td>
                    <td className="p-4 text-sm text-muted-foreground">{gasto.colaboradores?.nombre ?? '—'}</td>
                    <td className="p-4 text-sm text-muted-foreground font-mono">{formatDate(gasto.fecha)}</td>
                    <td className="p-4 text-sm font-mono font-semibold text-right text-destructive">
                      -{formatCurrency(Math.abs(gasto.monto))}
                    </td>
                    <td className="p-4">
                      <div className="flex gap-1 justify-end">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(gasto)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(gasto)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t.gastos.editarGasto : t.gastos.nuevoGasto}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t.gastos.concepto}</Label>
              <Input value={form.concepto} onChange={(e) => setForm({ ...form, concepto: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.gastos.monto}</Label>
                <Input type="number" value={form.monto} onChange={(e) => setForm({ ...form, monto: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>{t.gastos.fecha}</Label>
                <Input type="date" value={form.fecha} onChange={(e) => setForm({ ...form, fecha: e.target.value })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t.gastos.categoria}</Label>
              <Select value={form.categoria} onValueChange={(v) => setForm({ ...form, categoria: v as GastoCategoria })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((cat) => (
                    <SelectItem key={cat} value={cat}>{categoriaLabel(cat)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t.gastos.cliente}</Label>
                <Select value={form.cliente_id || 'none'} onValueChange={(v) => setForm({ ...form, cliente_id: v === 'none' ? '' : v })}>
                  <SelectTrigger><SelectValue placeholder={t.gastos.sinCliente} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t.gastos.sinCliente}</SelectItem>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.common.collaborators}</Label>
                <Select value={form.colaborador_id || 'none'} onValueChange={(v) => setForm({ ...form, colaborador_id: v === 'none' ? '' : v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {colaboradores.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t.gastos.notas}</Label>
              <Textarea value={form.notas} onChange={(e) => setForm({ ...form, notas: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>{t.common.cancelar}</Button>
            <Button onClick={handleSave} disabled={saving || !form.concepto.trim()}>
              {saving ? t.common.cargando : editing ? t.common.guardar : t.common.crear}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
