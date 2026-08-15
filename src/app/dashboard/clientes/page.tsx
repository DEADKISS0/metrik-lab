'use client'

import { useApp } from '@/contexts/AppContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Users } from 'lucide-react'

const MOCK_CLIENTS = [
  { id: '1', nombre: 'Sátiro', pago: 500000, servicios: ['Pauta'], color: '#e0603a', activo: true },
  { id: '2', nombre: 'Numa', pago: 1500000, servicios: ['Copywriting', 'Grabación', 'Edición', 'Pauta'], color: '#2f7d5b', activo: true },
  { id: '3', nombre: 'Plazoleta Jardín', pago: 1500000, servicios: ['Copywriting', 'Grabación', 'Edición', 'Pauta'], color: '#c99a2e', activo: true },
  { id: '4', nombre: 'La Carreta', pago: 250000, servicios: ['Administración', 'Community', 'Pauta'], color: '#6366f1', activo: true },
  { id: '5', nombre: 'Mar y Tierra — Zipaquirá', pago: 250000, servicios: ['Administración', 'Community', 'Pauta'], color: '#8b5cf6', activo: true },
  { id: '6', nombre: 'Mar y Tierra — Chía', pago: 500000, servicios: ['Copywriting', 'Grabación', 'Edición', 'Pauta'], color: '#ec4899', activo: true },
  { id: '7', nombre: 'Banca', pago: 2000000, servicios: ['Copywriting', 'Grabación', 'Edición', 'Pauta'], color: '#14b8a6', activo: true },
  { id: '8', nombre: 'Candilejas', pago: 2000000, servicios: ['Copywriting', 'Grabación', 'Edición', 'Pauta'], color: '#f59e0b', activo: true },
]

export default function ClientesPage() {
  const { t } = useApp()

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{t.clientes.titulo}</h1>
          <p className="text-muted-foreground mt-1">{t.clientes.subtitulo}</p>
        </div>
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
          {t.clientes.nuevoCliente}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {MOCK_CLIENTS.map((client) => (
          <Card key={client.id} className="group hover:shadow-md hover:border-gold/30 transition-all duration-200 cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className="h-10 w-10 rounded-lg flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: client.color }}
                  >
                    {client.nombre.charAt(0)}
                  </div>
                  <div>
                    <CardTitle className="text-base">{client.nombre}</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">
                      ${client.pago.toLocaleString('es-CO')}/mes
                    </p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {client.servicios.map((s) => (
                  <span key={s} className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {s}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
