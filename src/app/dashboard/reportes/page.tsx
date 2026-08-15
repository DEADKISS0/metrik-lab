'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, TrendingUp, TrendingDown, BarChart3 } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

const MESES_DATA = [
  { mes: 'Mar', ingresos: 7800000, gastos: 650000 },
  { mes: 'Abr', ingresos: 8200000, gastos: 720000 },
  { mes: 'May', ingresos: 8500000, gastos: 680000 },
  { mes: 'Jun', ingresos: 8900000, gastos: 750000 },
  { mes: 'Jul', ingresos: 9100000, gastos: 800000 },
  { mes: 'Ago', ingresos: 9300000, gastos: 788000 },
]

const CLIENTES_DATA = [
  { nombre: 'Banca', ingresos: 2000000, costos: 540000, neto: 730000 },
  { nombre: 'Candilejas', ingresos: 2000000, costos: 0, neto: 2000000 },
  { nombre: 'Numa', ingresos: 1500000, costos: 0, neto: 1500000 },
  { nombre: 'Plazoleta Jardín', ingresos: 1500000, costos: 0, neto: 1500000 },
  { nombre: 'La Carreta', ingresos: 250000, costos: 0, neto: 250000 },
  { nombre: 'MYT Zipaquirá', ingresos: 250000, costos: 0, neto: 250000 },
  { nombre: 'MYT Chía', ingresos: 500000, costos: 240000, neto: 260000 },
  { nombre: 'Sátiro', ingresos: 500000, costos: 0, neto: 500000 },
]

export default function ReportesPage() {
  const { t } = useApp()

  const maxIngresos = Math.max(...MESES_DATA.map(m => m.ingresos))

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.reportes.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.reportes.subtitulo}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            {t.reportes.exportarCSV}
          </Button>
          <Button variant="gold" className="gap-2">
            <Download className="h-4 w-4" />
            {t.reportes.exportarPDF}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">{t.reportes.mesActual}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{formatCurrency(9300000)}</div>
            <div className="flex items-center gap-1 mt-1">
              <TrendingUp className="h-3 w-3 text-success" />
              <span className="text-xs text-success">+2.2% vs mes anterior</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">{t.reportes.mesAnterior}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(9100000)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">{t.reportes.variacion}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">+{formatCurrency(200000)}</div>
            <div className="text-xs text-muted-foreground mt-1">+2.2% crecimiento</div>
          </CardContent>
        </Card>
      </div>

      {/* Income vs Expenses Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-gold" />
            {t.reportes.ingresosVsGastos}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {MESES_DATA.map((mes) => (
              <div key={mes.mes} className="flex items-center gap-4">
                <span className="text-sm font-mono w-8 text-muted-foreground">{mes.mes}</span>
                <div className="flex-1 flex gap-1 h-8">
                  <div
                    className="bg-success/80 rounded-md flex items-center justify-end pr-2 transition-all duration-500"
                    style={{ width: `${(mes.ingresos / maxIngresos) * 100}%` }}
                  >
                    <span className="text-[10px] text-white font-mono hidden sm:block">
                      {formatCurrency(mes.ingresos)}
                    </span>
                  </div>
                </div>
                <div className="w-20">
                  <div className="h-3 bg-destructive/20 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-destructive rounded-full transition-all duration-500"
                      style={{ width: `${(mes.gastos / 1000000) * 100}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {formatCurrency(mes.gastos)}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded bg-success/80" />
              <span>Ingresos</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-2.5 w-2.5 rounded bg-destructive" />
              <span>Gastos</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* By Client */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-gold" />
            {t.reportes.porCliente}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.common.cliente}</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">Ingresos</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">Costos</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">Neto</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">Margen</th>
                </tr>
              </thead>
              <tbody>
                {CLIENTES_DATA.map((c) => (
                  <tr key={c.nombre} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="p-4 text-sm font-medium">{c.nombre}</td>
                    <td className="p-4 text-sm font-mono text-right text-success">{formatCurrency(c.ingresos)}</td>
                    <td className="p-4 text-sm font-mono text-right text-destructive">
                      {c.costos > 0 ? `-${formatCurrency(c.costos)}` : '$0'}
                    </td>
                    <td className="p-4 text-sm font-mono text-right font-semibold">{formatCurrency(c.neto)}</td>
                    <td className="p-4 text-right">
                      <span className={`text-xs font-mono font-medium px-2 py-0.5 rounded-full ${
                        c.neto / c.ingresos >= 0.8 ? 'bg-success/10 text-success' :
                        c.neto / c.ingresos >= 0.5 ? 'bg-gold/10 text-gold' :
                        'bg-destructive/10 text-destructive'
                      }`}>
                        {((c.neto / c.ingresos) * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t bg-muted/50 font-semibold">
                  <td className="p-4 text-sm">Total</td>
                  <td className="p-4 text-sm font-mono text-right text-success">{formatCurrency(9300000)}</td>
                  <td className="p-4 text-sm font-mono text-right text-destructive">-{formatCurrency(788000)}</td>
                  <td className="p-4 text-sm font-mono text-right">{formatCurrency(7782000)}</td>
                  <td className="p-4 text-right">
                    <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-success/10 text-success">
                      83.7%
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
