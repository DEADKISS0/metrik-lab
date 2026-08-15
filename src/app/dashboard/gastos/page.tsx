'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Receipt, Download } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'

const MOCK_EXPENSES = [
  { id: '1', concepto: 'Dani — Edición 12 videos Numa', monto: 240000, categoria: 'produccion', cliente: 'Numa', fecha: '2026-08-01' },
  { id: '2', concepto: 'Papagato — Grabación Banca (2 sesiones)', monto: 300000, categoria: 'produccion', cliente: 'Banca', fecha: '2026-08-03' },
  { id: '3', concepto: 'Dani — Edición 12 videos Banca', monto: 240000, categoria: 'produccion', cliente: 'Banca', fecha: '2026-08-05' },
  { id: '4', concepto: 'ManyChat — Suscripción', monto: 80000, categoria: 'herramientas', cliente: null, fecha: '2026-08-01' },
  { id: '5', concepto: 'Viático Numa', monto: 8000, categoria: 'viaticos', cliente: 'Numa', fecha: '2026-08-10' },
  { id: '6', concepto: 'Pauta Facebook — Sátiro', monto: 150000, categoria: 'pauta', cliente: 'Sátiro', fecha: '2026-08-07' },
]

const CATEGORIA_COLORS: Record<string, string> = {
  produccion: 'bg-blue-500/10 text-blue-500',
  pauta: 'bg-purple-500/10 text-purple-500',
  herramientas: 'bg-gold/10 text-gold',
  viaticos: 'bg-orange-500/10 text-orange-500',
  otro: 'bg-muted text-muted-foreground',
}

export default function GastosPage() {
  const { t } = useApp()

  const totalGastos = MOCK_EXPENSES.reduce((sum, e) => sum + e.monto, 0)

  const porCategoria = MOCK_EXPENSES.reduce((acc, e) => {
    const cat = e.categoria || 'otro'
    acc[cat] = (acc[cat] || 0) + e.monto
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.gastos.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.gastos.subtitulo}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            {t.gastos.exportar}
          </Button>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t.gastos.nuevoGasto}
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">{t.gastos.totalGastos}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{formatCurrency(totalGastos)}</div>
          </CardContent>
        </Card>
        {Object.entries(porCategoria).map(([cat, amount]) => (
          <Card key={cat}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${CATEGORIA_COLORS[cat]?.split(' ')[0]}`} />
                {t.gastos[cat as keyof typeof t.gastos] || cat}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold font-mono">{formatCurrency(amount as number)}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Expenses Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.concepto}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.categoria}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.cliente}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.gastos.fecha}</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">{t.gastos.monto}</th>
                </tr>
              </thead>
              <tbody>
                {MOCK_EXPENSES.map((expense) => (
                  <tr key={expense.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="p-4 text-sm font-medium">{expense.concepto}</td>
                    <td className="p-4">
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${CATEGORIA_COLORS[expense.categoria] || CATEGORIA_COLORS.otro}`}>
                        {t.gastos[expense.categoria as keyof typeof t.gastos] || expense.categoria}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">{expense.cliente || '—'}</td>
                    <td className="p-4 text-sm text-muted-foreground font-mono">{formatDate(expense.fecha)}</td>
                    <td className="p-4 text-sm font-mono font-semibold text-right text-destructive">
                      -{formatCurrency(expense.monto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
