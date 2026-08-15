'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, UserCog, Mail } from 'lucide-react'
import { formatCurrency, getInitials } from '@/lib/utils'

const MOCK_COLLABORATORS = [
  { id: '1', nombre: 'Alejandra', rol: 'Dirección estratégica y operativa', tarifa: null, tipo_tarifa: null, email: null },
  { id: '2', nombre: 'Naoki', rol: 'Socio · apoyo operativo', tarifa: null, tipo_tarifa: null, email: null },
  { id: '3', nombre: 'Papagato', rol: 'Fotografía / grabación', tarifa: 150000, tipo_tarifa: 'por_sesion', email: null },
  { id: '4', nombre: 'Dani', rol: 'Edición de video', tarifa: 20000, tipo_tarifa: 'por_video', email: null },
  { id: '5', nombre: 'RR (Medellín)', rol: 'Proveedor · cruce + proyección', tarifa: null, tipo_tarifa: null, email: null },
]

export default function EquipoPage() {
  const { t } = useApp()

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.equipo.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.equipo.subtitulo}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2">
            <Mail className="h-4 w-4" />
            {t.equipo.invitar}
          </Button>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            {t.equipo.nuevoColaborador}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MOCK_COLLABORATORS.map((collab) => (
          <Card key={collab.id} className="hover:shadow-md transition-all duration-200">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-gold/20 flex items-center justify-center text-gold font-semibold">
                  {getInitials(collab.nombre)}
                </div>
                <div>
                  <CardTitle className="text-base">{collab.nombre}</CardTitle>
                  <p className="text-xs text-muted-foreground">{collab.rol}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {collab.tarifa && (
                <div className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                  <span className="text-xs text-muted-foreground">
                    {collab.tipo_tarifa === 'por_video' ? t.equipo.porVideo : t.equipo.porSesion}
                  </span>
                  <span className="text-sm font-mono font-semibold">{formatCurrency(collab.tarifa)}</span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
