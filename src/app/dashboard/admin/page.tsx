'use client'

import { useCallback } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { useIsAdmin } from '@/hooks/use-is-admin'
import { useFetch } from '@/hooks/use-fetch'
import type { BugReport } from '@/lib/types'
import { PageHeader } from '@/components/shared/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { ShieldAlert, Bug, Trash2 } from 'lucide-react'
import { formatDateTime } from '@/lib/utils'
import toast from 'react-hot-toast'

const ESTADOS: { value: BugReport['estado']; label: string }[] = [
  { value: 'nuevo', label: 'Nuevo' },
  { value: 'en_revision', label: 'En revisión' },
  { value: 'resuelto', label: 'Resuelto' },
  { value: 'cerrado', label: 'Cerrado' },
]

export default function AdminBugsPage() {
  const supabase = createClient()
  const { isAdmin, loading: adminLoading } = useIsAdmin()

  const fetcher = useCallback(async () => {
    const { data, error } = await supabase
      .from('bug_reports')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return data
  }, [supabase])

  const { data: reports, loading, error, reload } = useFetch(fetcher, [isAdmin])

  const handleEstado = async (report: BugReport, estado: BugReport['estado']) => {
    const { error: updateError } = await supabase.from('bug_reports').update({ estado }).eq('id', report.id)
    if (updateError) { toast.error(updateError.message); return }
    toast.success('Estado actualizado')
    reload()
  }

  const handleDelete = async (report: BugReport) => {
    if (!window.confirm('¿Eliminar este reporte?')) return
    const { error: deleteError } = await supabase.from('bug_reports').delete().eq('id', report.id)
    if (deleteError) { toast.error(deleteError.message); return }
    toast.success('Reporte eliminado')
    reload()
  }

  if (adminLoading) {
    return <div className="space-y-4 animate-fade-in"><Skeleton className="h-40" /></div>
  }

  if (!isAdmin) {
    return (
      <div className="glass-panel rounded-2xl p-10 text-center space-y-3 animate-fade-in">
        <ShieldAlert className="h-12 w-12 mx-auto text-destructive" />
        <h1 className="text-xl font-semibold">Acceso restringido</h1>
        <p className="text-muted-foreground max-w-md mx-auto text-sm">
          Solo los administradores de Metrik·Lab pueden ver el panel de incidencias.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Incidencias"
        subtitle="Todos los reportes de bugs de todos los usuarios"
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : error ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
      ) : !reports?.length ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-muted-foreground">
          Aún no hay reportes de bugs.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div key={report.id} className="glass-panel rounded-2xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Bug className="h-4 w-4 text-primary shrink-0" />
                    <span className="text-sm font-medium">{report.descripcion}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5 space-y-0.5">
                    <span className="block">
                      <span className="font-medium text-foreground/80">{report.full_name_reporter || 'Usuario'} </span>
                      · {report.email_reporter || 'sin email'} · {formatDateTime(report.created_at)}
                    </span>
                    {report.url && <span className="block">Ruta: <code className="text-[11px]">{report.url}</code></span>}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Select value={report.estado} onValueChange={(v) => handleEstado(report, v as BugReport['estado'])}>
                    <SelectTrigger className="w-36 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ESTADOS.map((e) => (
                        <SelectItem key={e.value} value={e.value}>{e.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(report)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {report.screenshot && (
                <button
                  type="button"
                  className="mt-3 block"
                  onClick={() => typeof window !== 'undefined' && window.open(report.screenshot!, '_blank')}
                >
                  <Image
                    src={report.screenshot}
                    alt="Pantallazo"
                    width={420}
                    height={240}
                    unoptimized
                    className="rounded-xl border border-border/50 max-h-52 object-cover object-top bg-black/30 hover:opacity-90 transition-opacity"
                  />
                </button>
              )}
              {report.user_agent && (
                <p className="text-[10px] text-muted-foreground/60 mt-2 break-all">
                  User-Agent: {report.user_agent}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
