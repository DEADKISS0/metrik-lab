'use client'

import { useCallback, useMemo } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { useFetch } from '@/hooks/use-fetch'
import type { Cliente, Gasto } from '@/lib/types'
import { formatCurrency, toLocalDateStr } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { BarChart3, Download } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts'

type ClienteReporte = {
  id: string
  nombre: string
  ingresos: number
  cobrado: number
  costos: number
  neto: number
}

type ReportData = {
  chartData: { mes: string; ingresos: number | null; gastos: number }[]
  clientes: ClienteReporte[]
  hasData: boolean
}

const MESES_CORTOS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

function getLast6Months(): { key: string; label: string; start: string; end: string }[] {
  const months = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const start = toLocalDateStr(new Date(d.getFullYear(), d.getMonth(), 1))
    const end = toLocalDateStr(new Date(d.getFullYear(), d.getMonth() + 1, 0))
    months.push({
      key: `${d.getFullYear()}-${d.getMonth()}`,
      label: MESES_CORTOS[d.getMonth()],
      start,
      end,
    })
  }
  return months
}

function exportReportCSV(clientes: ClienteReporte[]) {
  const headers = ['Cliente', 'Ingresos', 'Cobrado', 'Costos', 'Neto', 'Margen']
  const rows = clientes.map((c) => [
    `"${c.nombre.replace(/"/g, '""')}"`,
    c.ingresos,
    c.cobrado,
    c.costos,
    c.neto,
    c.ingresos > 0 ? `${((c.neto / c.ingresos) * 100).toFixed(1)}%` : '0%',
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `reportes-${new Date().toISOString().split('T')[0]}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportesPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()

    const uid = user?.id

const fetcher = useCallback(async (): Promise<ReportData> => {
    if (!uid) return { chartData: [], clientes: [], hasData: false }

    const months = getLast6Months()
    const rangeStart = months[0].start
    const rangeEnd = months[months.length - 1].end

    const [clientesRes, gastosRes, pagosRes] = await Promise.all([
      supabase.from('clientes').select('*').eq('owner_id', uid).eq('activo', true),
      supabase.from('gastos').select('*').eq('owner_id', uid).gte('fecha', rangeStart).lte('fecha', rangeEnd),
      supabase.from('pagos').select('cliente_id, monto, fecha').eq('owner_id', uid),
    ])

    if (clientesRes.error) throw new Error(clientesRes.error.message)
    if (gastosRes.error) throw new Error(gastosRes.error.message)
    if (pagosRes.error) throw new Error(pagosRes.error.message)

    const clientesList = clientesRes.data ?? []
    const gastosList = gastosRes.data ?? []
    const pagosList = pagosRes.data ?? []

    // Pagos del mes vigente por cliente (cobrado vs facturado)
    const mesActual = months[months.length - 1]
    const cobradoPorCliente: Record<string, number> = {}
    for (const p of pagosList) {
      if (p.fecha >= mesActual.start && p.fecha <= mesActual.end) {
        cobradoPorCliente[p.cliente_id] = (cobradoPorCliente[p.cliente_id] ?? 0) + p.monto
      }
    }

    const facturacionMensual = clientesList.reduce((sum, c) => sum + c.pago_mensual, 0)

    // No historical income data exists (only current recurring billing from
    // active clients), so report it only for the current month instead of
    // fabricating an identical value for all 6 months.
    const chartData = months.map((m, idx) => {
      const gastosMes = gastosList
        .filter((g: Gasto) => g.fecha >= m.start && g.fecha <= m.end)
        .reduce((sum, g) => sum + g.monto, 0)
      return {
        mes: m.label,
        ingresos: idx === months.length - 1 ? facturacionMensual : null,
        gastos: gastosMes,
      }
    })

    // General expenses (no client assigned) must count in the global totals,
    // otherwise the footer cost total disagrees with the chart.
    const gastosSinCliente = gastosList
      .filter((g: Gasto) => !g.cliente_id)
      .reduce((sum, g) => sum + g.monto, 0)

    const clientesReporte: ClienteReporte[] = [
      ...clientesList.map((c: Cliente) => {
        const costos = gastosList
          .filter((g: Gasto) => g.cliente_id === c.id)
          .reduce((sum, g) => sum + g.monto, 0)
        const ingresos = c.pago_mensual
        const cobrado = cobradoPorCliente[c.id] ?? 0
        return { id: c.id, nombre: c.nombre, ingresos, cobrado, costos, neto: ingresos - costos }
      }),
      ...(gastosSinCliente > 0
        ? [{ id: 'sin-cliente', nombre: 'Sin cliente', ingresos: 0, cobrado: 0, costos: gastosSinCliente, neto: -gastosSinCliente }]
        : []),
    ].sort((a, b) => b.neto - a.neto)

    const hasData = clientesList.length > 0 || gastosList.length > 0

    return { chartData, clientes: clientesReporte, hasData }
  }, [uid, supabase])

  const { data, loading, error } = useFetch(fetcher, [user?.id])

  // Memoize so the reference is stable across renders (used below as a dep).
  const reportClientes = useMemo(() => data?.clientes ?? [], [data])
  const totals = useMemo(() => {
    if (!reportClientes.length) return { ingresos: 0, cobrado: 0, costos: 0, neto: 0 }
    return reportClientes.reduce(
      (acc, c) => ({ ingresos: acc.ingresos + c.ingresos, cobrado: acc.cobrado + c.cobrado, costos: acc.costos + c.costos, neto: acc.neto + c.neto }),
      { ingresos: 0, cobrado: 0, costos: 0, neto: 0 }
    )
  }, [reportClientes])

  if (error) {
    return <div className="glass-panel rounded-2xl p-8 text-center text-destructive">{error}</div>
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={t.reportes.titulo} subtitle={t.reportes.subtitulo}>
        <Button
          variant="outline"
          className="gap-2"
          onClick={() => data?.clientes.length && exportReportCSV(data.clientes)}
          disabled={!data?.clientes.length}
        >
          <Download className="h-4 w-4" />
          {t.reportes.exportarCSV}
        </Button>
      </PageHeader>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-80" />
          <Skeleton className="h-64" />
        </div>
      ) : !data?.hasData ? (
        <EmptyState
          icon={BarChart3}
          title={t.reportes.sinDatos}
          description={t.reportes.subtitulo}
        />
      ) : (
        <>
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-6">
              <BarChart3 className="h-5 w-5 text-primary" />
              {t.reportes.ingresosVsGastos}
            </h2>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="mes" stroke="rgba(255,255,255,0.5)" fontSize={12} />
                  <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`} />
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ background: 'rgba(20,10,40,0.95)', border: '1px solid rgba(139,92,246,0.3)', borderRadius: '12px' }}
                  />
                  <Legend />
                  <Bar dataKey="ingresos" name="Ingresos (mes actual)" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gastos" name="Gastos" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-border/50">
              <h2 className="text-lg font-semibold">{t.reportes.porCliente}</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.common.cliente}</th>
                    <th className="text-right p-4 text-xs font-medium text-muted-foreground">Ingresos</th>
                    <th className="text-right p-4 text-xs font-medium text-muted-foreground">{t.reportes.cobrado}</th>
                    <th className="text-right p-4 text-xs font-medium text-muted-foreground">Costos</th>
                    <th className="text-right p-4 text-xs font-medium text-muted-foreground">Neto</th>
                    <th className="text-right p-4 text-xs font-medium text-muted-foreground">Margen</th>
                  </tr>
                </thead>
                <tbody>
                  {data.clientes.map((c) => (
                    <tr key={c.id} className="border-b border-border/30 last:border-0 hover:bg-muted/20 transition-colors">
                      <td className="p-4 text-sm font-medium">{c.nombre}</td>
                      <td className="p-4 text-sm font-mono text-right text-success">{formatCurrency(c.ingresos)}</td>
                      <td className="p-4 text-sm font-mono text-right">{formatCurrency(c.cobrado)}</td>
                      <td className="p-4 text-sm font-mono text-right text-destructive">
                        {c.costos > 0 ? `-${formatCurrency(c.costos)}` : formatCurrency(0)}
                      </td>
                      <td className="p-4 text-sm font-mono text-right font-semibold">{formatCurrency(c.neto)}</td>
                      <td className="p-4 text-right">
                        <span className={`text-xs font-mono font-medium px-2 py-0.5 rounded-full ${
                          c.ingresos > 0 && c.neto / c.ingresos >= 0.8 ? 'bg-success/10 text-success' :
                          c.ingresos > 0 && c.neto / c.ingresos >= 0.5 ? 'bg-primary/10 text-primary' :
                          'bg-destructive/10 text-destructive'
                        }`}>
                          {c.ingresos > 0 ? `${((c.neto / c.ingresos) * 100).toFixed(1)}%` : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border/50 bg-muted/30 font-semibold">
                    <td className="p-4 text-sm">Total</td>
                    <td className="p-4 text-sm font-mono text-right text-success">{formatCurrency(totals.ingresos)}</td>
                    <td className="p-4 text-sm font-mono text-right">{formatCurrency(totals.cobrado)}</td>
                    <td className="p-4 text-sm font-mono text-right text-destructive">-{formatCurrency(totals.costos)}</td>
                    <td className="p-4 text-sm font-mono text-right">{formatCurrency(totals.neto)}</td>
                    <td className="p-4 text-right">
                      <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-success/10 text-success">
                        {totals.ingresos > 0 ? `${((totals.neto / totals.ingresos) * 100).toFixed(1)}%` : '—'}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
