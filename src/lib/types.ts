import type { Database } from '@/types/database'

export type Tables = Database['public']['Tables']

export type Cliente = Tables['clientes']['Row']
export type ClienteInsert = Tables['clientes']['Insert']
export type ClienteUpdate = Tables['clientes']['Update']

export type Proyecto = Tables['proyectos']['Row']
export type ProyectoInsert = Tables['proyectos']['Insert']
export type ProyectoUpdate = Tables['proyectos']['Update']

export type Tarea = Tables['tareas']['Row']
export type Gasto = Tables['gastos']['Row']
export type GastoInsert = Tables['gastos']['Insert']
export type Colaborador = Tables['colaboradores']['Row']
export type ColaboradorInsert = Tables['colaboradores']['Insert']
export type CalendarioEvento = Tables['calendario_eventos']['Row']
export type CalendarioEventoInsert = Tables['calendario_eventos']['Insert']
export type Invitacion = Tables['invitaciones']['Row']
export type BugReport = Tables['bug_reports']['Row']
export type BugReportInsert = Tables['bug_reports']['Insert']
export type GoogleToken = Tables['google_tokens']['Row']
export type Pago = Tables['pagos']['Row']
export type PagoInsert = Tables['pagos']['Insert']
export type Profile = Tables['profiles']['Row']

export type ProyectoEstado = Proyecto['estado']
export type ProyectoPrioridad = Proyecto['prioridad']
export type GastoCategoria = NonNullable<Gasto['categoria']>

export type ProyectoWithCliente = Proyecto & {
  clientes: Pick<Cliente, 'nombre' | 'color'> | null
}

export type GastoWithRelations = Gasto & {
  clientes: Pick<Cliente, 'nombre'> | null
  colaboradores: Pick<Colaborador, 'nombre'> | null
}
