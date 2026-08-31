export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          notification_pref: 'popup' | 'email' | 'both' | 'none'
          language: 'es' | 'en'
          perfil_tipo: 'persona' | 'emprendedor' | 'agencia_pequena' | 'empresa' | null
          negocio_nombre: string | null
          negocio_desc: string | null
          color_primario: string | null
          marca_icono: string | null
          sidebar_order: Json | null
          onboarded: boolean | null
          created_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          avatar_url?: string | null
          notification_pref?: 'popup' | 'email' | 'both' | 'none'
          language?: 'es' | 'en'
          perfil_tipo?: 'persona' | 'emprendedor' | 'agencia_pequena' | 'empresa' | null
          negocio_nombre?: string | null
          negocio_desc?: string | null
          color_primario?: string | null
          marca_icono?: string | null
          sidebar_order?: Json | null
          onboarded?: boolean | null
          created_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          avatar_url?: string | null
          notification_pref?: 'popup' | 'email' | 'both' | 'none'
          language?: 'es' | 'en'
          perfil_tipo?: 'persona' | 'emprendedor' | 'agencia_pequena' | 'empresa' | null
          negocio_nombre?: string | null
          negocio_desc?: string | null
          color_primario?: string | null
          marca_icono?: string | null
          sidebar_order?: Json | null
          onboarded?: boolean | null
          created_at?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          id: string
          owner_id: string
          nombre: string
          slug: string | null
          pago_mensual: number
          servicios: string[]
          notas: string | null
          color: string
          activo: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          nombre: string
          slug?: string | null
          pago_mensual?: number
          servicios?: string[]
          notas?: string | null
          color?: string
          activo?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          nombre?: string
          slug?: string | null
          pago_mensual?: number
          servicios?: string[]
          notas?: string | null
          color?: string
          activo?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      colaboradores: {
        Row: {
          id: string
          owner_id: string
          nombre: string
          rol: string | null
          tarifa: number | null
          tipo_tarifa: string | null
          email: string | null
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          nombre: string
          rol?: string | null
          tarifa?: number | null
          tipo_tarifa?: string | null
          email?: string | null
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          nombre?: string
          rol?: string | null
          tarifa?: number | null
          tipo_tarifa?: string | null
          email?: string | null
          notas?: string | null
          created_at?: string
        }
        Relationships: []
      }
      proyectos: {
        Row: {
          id: string
          owner_id: string
          cliente_id: string | null
          titulo: string
          descripcion: string | null
          estado: 'pendiente' | 'en_progreso' | 'revision' | 'completado'
          prioridad: 'baja' | 'media' | 'alta' | 'urgente'
          fecha_inicio: string | null
          fecha_fin: string | null
          horas_estimadas: number | null
          horas_reales: number | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cliente_id?: string | null
          titulo: string
          descripcion?: string | null
          estado?: 'pendiente' | 'en_progreso' | 'revision' | 'completado'
          prioridad?: 'baja' | 'media' | 'alta' | 'urgente'
          fecha_inicio?: string | null
          fecha_fin?: string | null
          horas_estimadas?: number | null
          horas_reales?: number | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cliente_id?: string | null
          titulo?: string
          descripcion?: string | null
          estado?: 'pendiente' | 'en_progreso' | 'revision' | 'completado'
          prioridad?: 'baja' | 'media' | 'alta' | 'urgente'
          fecha_inicio?: string | null
          fecha_fin?: string | null
          horas_estimadas?: number | null
          horas_reales?: number | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'proyectos_cliente_id_fkey',
            columns: ['cliente_id'],
            referencedRelation: 'clientes',
            referencedColumns: ['id'],
          },
        ]
      }
      tareas: {
        Row: {
          id: string
          proyecto_id: string
          titulo: string
          completada: boolean
          colaborador_id: string | null
          fecha_limite: string | null
          created_at: string
        }
        Insert: {
          id?: string
          proyecto_id: string
          titulo: string
          completada?: boolean
          colaborador_id?: string | null
          fecha_limite?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          proyecto_id?: string
          titulo?: string
          completada?: boolean
          colaborador_id?: string | null
          fecha_limite?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'tareas_proyecto_id_fkey',
            columns: ['proyecto_id'],
            referencedRelation: 'proyectos',
            referencedColumns: ['id'],
          },
        ]
      }
      gastos: {
        Row: {
          id: string
          owner_id: string
          cliente_id: string | null
          colaborador_id: string | null
          concepto: string
          monto: number
          categoria: string | null
          fecha: string
          comprobante_url: string | null
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cliente_id?: string | null
          colaborador_id?: string | null
          concepto: string
          monto: number
          categoria?: string | null
          fecha?: string
          comprobante_url?: string | null
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cliente_id?: string | null
          colaborador_id?: string | null
          concepto?: string
          monto?: number
          categoria?: string | null
          fecha?: string
          comprobante_url?: string | null
          notas?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'gastos_cliente_id_fkey',
            columns: ['cliente_id'],
            referencedRelation: 'clientes',
            referencedColumns: ['id'],
          },
          {
            foreignKeyName: 'gastos_colaborador_id_fkey',
            columns: ['colaborador_id'],
            referencedRelation: 'colaboradores',
            referencedColumns: ['id'],
          },
        ]
      }
      calendario_eventos: {
        Row: {
          id: string
          owner_id: string
          cliente_id: string | null
          titulo: string
          descripcion: string | null
          fecha_inicio: string
          fecha_fin: string
          todo_dia: boolean
          google_event_id: string | null
          color: string | null
          recordatorio_minutos: number
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cliente_id?: string | null
          titulo: string
          descripcion?: string | null
          fecha_inicio: string
          fecha_fin: string
          todo_dia?: boolean
          google_event_id?: string | null
          color?: string | null
          recordatorio_minutos?: number
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cliente_id?: string | null
          titulo?: string
          descripcion?: string | null
          fecha_inicio?: string
          fecha_fin?: string
          todo_dia?: boolean
          google_event_id?: string | null
          color?: string | null
          recordatorio_minutos?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'calendario_eventos_cliente_id_fkey',
            columns: ['cliente_id'],
            referencedRelation: 'clientes',
            referencedColumns: ['id'],
          },
        ]
      }
      notificaciones: {
        Row: {
          id: string
          user_id: string
          tipo: string
          titulo: string | null
          mensaje: string | null
          leida: boolean
          link: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          tipo: string
          titulo?: string | null
          mensaje?: string | null
          leida?: boolean
          link?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          tipo?: string
          titulo?: string | null
          mensaje?: string | null
          leida?: boolean
          link?: string | null
          created_at?: string
        }
        Relationships: []
      }
      invitaciones: {
        Row: {
          id: string
          owner_id: string
          email: string
          rol: string
          token: string
          aceptada: boolean
          expires_at: string
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          email: string
          rol?: string
          token?: string
          aceptada?: boolean
          expires_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          email?: string
          rol?: string
          token?: string
          aceptada?: boolean
          expires_at?: string
          created_at?: string
        }
        Relationships: []
      }
      pagos: {
        Row: {
          id: string
          owner_id: string
          cliente_id: string
          monto: number
          fecha: string
          metodo: string | null
          notas: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          cliente_id: string
          monto: number
          fecha?: string
          metodo?: string | null
          notas?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          cliente_id?: string
          monto?: number
          fecha?: string
          metodo?: string | null
          notas?: string | null
          created_at?: string
        }
        Relationships: []
      }
      bug_reports: {
        Row: {
          id: string
          owner_id: string
          descripcion: string
          url: string | null
          user_agent: string | null
          screenshot: string | null
          estado: 'nuevo' | 'en_revision' | 'resuelto' | 'cerrado'
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          descripcion: string
          url?: string | null
          user_agent?: string | null
          screenshot?: string | null
          estado?: 'nuevo' | 'en_revision' | 'resuelto' | 'cerrado'
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          descripcion?: string
          url?: string | null
          user_agent?: string | null
          screenshot?: string | null
          estado?: 'nuevo' | 'en_revision' | 'resuelto' | 'cerrado'
          created_at?: string
        }
        Relationships: []
      }
      google_tokens: {
        Row: {
          id: string
          owner_id: string
          access_token: string
          refresh_token: string
          expires_at: string
          scope: string | null
          calendar_email: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          access_token: string
          refresh_token: string
          expires_at: string
          scope?: string | null
          calendar_email?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          access_token?: string
          refresh_token?: string
          expires_at?: string
          scope?: string | null
          calendar_email?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}
