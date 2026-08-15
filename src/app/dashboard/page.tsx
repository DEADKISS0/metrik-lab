'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import {
  DollarSign, TrendingUp, FolderKanban, AlertTriangle,
  CheckCircle2, Clock, Calendar
} from 'lucide-react'

const MOCK_DATA = {
  facturacion: 9300000,
  gastos: 788000,
  utilidad: 7782000,
  proyectosActivos: 7,
  tareasHoy: 3,
  eventosHoy: 2,
  alertas: 2,
}

export default function DashboardPage() {
  const { t } = useApp()

  const kpis = [
    {
      title: t.dashboard.facturacionMes,
      value: formatCurrency(MOCK_DATA.facturacion),
      icon: DollarSign,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      title: t.dashboard.gastosMes,
      value: formatCurrency(MOCK_DATA.gastos),
      icon: TrendingUp,
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
    },
    {
      title: t.dashboard.utilidadNeta,
      value: formatCurrency(MOCK_DATA.utilidad),
      icon: DollarSign,
      color: 'text-gold',
      bgColor: 'bg-gold/10',
    },
    {
      title: t.dashboard.proyectosActivos,
      value: MOCK_DATA.proyectosActivos.toString(),
      icon: FolderKanban,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
  ]

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t.dashboard.titulo}</h1>
        <p className="text-muted-foreground mt-1">{t.dashboard.subtitulo}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <Card key={kpi.title} className="relative overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {kpi.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                <kpi.icon className={`h-4 w-4 ${kpi.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{kpi.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two columns: Tasks + Events */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-gold" />
              {t.dashboard.proximasTareas}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { title: 'Revisar creativos de Numa', time: '10:00 AM', client: 'Numa' },
              { title: 'Publicar contenido Plazoleta', time: '2:00 PM', client: 'Plazoleta Jardín' },
              { title: 'Reporte mensual Banca', time: '4:00 PM', client: 'Banca' },
            ].map((task, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-2 w-2 rounded-full bg-gold shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{task.title}</p>
                  <p className="text-xs text-muted-foreground">{task.client}</p>
                </div>
                <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">{task.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gold" />
              {t.dashboard.eventosHoy}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { title: 'Reunión con Sátiro', time: '9:00 AM - 10:00 AM', type: 'Reunión' },
              { title: 'Grabación Candilejas', time: '3:00 PM - 6:00 PM', type: 'Producción' },
            ].map((event, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-10 w-1 rounded-full bg-gold shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{event.title}</p>
                  <p className="text-xs text-muted-foreground">{event.type}</p>
                </div>
                <span className="text-xs text-muted-foreground font-mono whitespace-nowrap">{event.time}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            {t.dashboard.alertas}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { title: 'Mar y Tierra Chía — confirmar edición', desc: 'La edición de Dani ($240.000) está como costo propio. ¿El cliente también cubre a Dani?' },
            { title: 'Proyección RR ($500.000/mes)', desc: 'Definir desde cuándo se factura y cómo se calcula el % de ventas.' },
          ].map((alert, i) => (
            <div key={i} className="flex gap-3 p-3 rounded-lg border border-destructive/20 bg-destructive/5">
              <div className="h-5 w-5 rounded-full bg-destructive/20 flex items-center justify-center shrink-0 mt-0.5">
                <span className="text-destructive text-xs font-bold">!</span>
              </div>
              <div>
                <p className="text-sm font-medium">{alert.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{alert.desc}</p>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Projection */}
      <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
        <p className="text-sm text-gold/80 font-mono">
          <span className="font-semibold text-gold">Proyección por cobrar · RR</span> (% ventas Sátiro · Harbin · Plazoleta): <span className="font-semibold text-gold">+$500.000/mes</span> — aún no se factura.
        </p>
      </div>
    </div>
  )
}
