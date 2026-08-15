'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Calendar, Link as LinkIcon, ChevronLeft, ChevronRight } from 'lucide-react'

const MOCK_EVENTS = [
  { id: '1', titulo: 'Reunión con Sátiro', inicio: '2026-08-14T09:00:00', fin: '2026-08-14T10:00:00', cliente: 'Sátiro', color: '#e0603a' },
  { id: '2', titulo: 'Grabación Candilejas', inicio: '2026-08-14T15:00:00', fin: '2026-08-14T18:00:00', cliente: 'Candilejas', color: '#f59e0b' },
  { id: '3', titulo: 'Entrega Numa — Lote 3', inicio: '2026-08-15T12:00:00', fin: '2026-08-15T12:30:00', cliente: 'Numa', color: '#2f7d5b' },
  { id: '4', titulo: 'Pauta Banca — revisión', inicio: '2026-08-16T10:00:00', fin: '2026-08-16T11:00:00', cliente: 'Banca', color: '#14b8a6' },
]

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

export default function CalendarioPage() {
  const { t } = useApp()
  const today = new Date()
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()
  const firstDay = (new Date(today.getFullYear(), today.getMonth(), 1).getDay() + 6) % 7

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1)
  const blanks = Array.from({ length: firstDay }, (_, i) => i)

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.calendario.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.calendario.subtitulo}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2">
            <LinkIcon className="h-4 w-4" />
            {t.calendario.conectarGoogle}
          </Button>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t.calendario.nuevoEvento}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{MESES[today.getMonth()]} {today.getFullYear()}</CardTitle>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-px bg-border rounded-lg overflow-hidden">
              {DIAS.map((d) => (
                <div key={d} className="bg-muted p-2 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
              {blanks.map((b) => (
                <div key={`blank-${b}`} className="bg-background p-2 min-h-[80px]" />
              ))}
              {days.map((day) => {
                const isToday = day === today.getDate()
                return (
                  <div
                    key={day}
                    className={`bg-background p-2 min-h-[80px] hover:bg-muted/50 transition-colors cursor-pointer ${
                      isToday ? 'ring-2 ring-gold ring-inset' : ''
                    }`}
                  >
                    <span className={`text-xs font-medium ${isToday ? 'text-gold' : ''}`}>
                      {day}
                    </span>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Today's Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-gold" />
              {t.calendario.hoy}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_EVENTS.filter(e => e.inicio.includes('2026-08-14')).map((event) => (
              <div key={event.id} className="flex gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="h-full w-1 rounded-full shrink-0" style={{ backgroundColor: event.color }} />
                <div>
                  <p className="text-sm font-medium">{event.titulo}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(event.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                    {' — '}
                    {new Date(event.fin).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                  </p>
                  <p className="text-xs text-muted-foreground">{event.cliente}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
