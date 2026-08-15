'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, GripVertical } from 'lucide-react'

const COLUMNAS = [
  { id: 'pendiente', label: 'Pendiente', color: 'bg-muted-foreground' },
  { id: 'en_progreso', label: 'En progreso', color: 'bg-gold' },
  { id: 'revision', label: 'Revisión', color: 'bg-blue-500' },
  { id: 'completado', label: 'Completado', color: 'bg-success' },
]

const MOCK_PROJECTS = [
  { id: '1', titulo: 'Campaña Numa Agosto', cliente: 'Numa', estado: 'en_progreso', prioridad: 'alta', fechaFin: '2026-08-30' },
  { id: '2', titulo: 'Contenido Plazoleta — Sem 3', cliente: 'Plazoleta Jardín', estado: 'pendiente', prioridad: 'media', fechaFin: '2026-08-21' },
  { id: '3', titulo: 'Pauta Banca — Agosto', cliente: 'Banca', estado: 'en_progreso', prioridad: 'urgente', fechaFin: '2026-08-15' },
  { id: '4', titulo: 'Edición Candilejas — Lote 2', cliente: 'Candilejas', estado: 'revision', prioridad: 'media', fechaFin: '2026-08-18' },
  { id: '5', titulo: 'Reporte Mensual Sátiro', cliente: 'Sátiro', estado: 'completado', prioridad: 'baja', fechaFin: '2026-08-10' },
  { id: '6', titulo: 'Grabación MYT Chía', cliente: 'Mar y Tierra — Chía', estado: 'pendiente', prioridad: 'alta', fechaFin: '2026-08-22' },
]

const PRIORIDAD_COLORS: Record<string, string> = {
  baja: 'bg-muted text-muted-foreground',
  media: 'bg-blue-500/10 text-blue-500',
  alta: 'bg-gold/10 text-gold',
  urgente: 'bg-destructive/10 text-destructive',
}

export default function ProyectosPage() {
  const { t } = useApp()

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.proyectos.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.proyectos.subtitulo}</p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          {t.proyectos.nuevoProyecto}
        </Button>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNAS.map((col) => {
          const projects = MOCK_PROJECTS.filter((p) => p.estado === col.id)
          return (
            <div key={col.id} className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <div className={`h-2.5 w-2.5 rounded-full ${col.color}`} />
                <h3 className="text-sm font-semibold">{col.label}</h3>
                <span className="text-xs text-muted-foreground font-mono">({projects.length})</span>
              </div>
              <div className="space-y-2 min-h-[200px] rounded-xl bg-muted/30 p-2">
                {projects.map((project) => (
                  <Card key={project.id} className="cursor-grab active:cursor-grabbing hover:shadow-md transition-all duration-200">
                    <CardContent className="p-3">
                      <div className="flex items-start gap-2">
                        <GripVertical className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5 opacity-0 group-hover:opacity-100" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{project.titulo}</p>
                          <p className="text-xs text-muted-foreground mt-1">{project.cliente}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${PRIORIDAD_COLORS[project.prioridad]}`}>
                              {t.proyectos[project.prioridad as keyof typeof t.proyectos]}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {project.fechaFin}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
