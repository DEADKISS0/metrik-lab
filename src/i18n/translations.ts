export type Locale = 'es' | 'en'

export interface Translations {
  app: { name: string; tagline: string }
  auth: { loginTitle: string; loginSubtitle: string; loginButton: string; loggingIn: string; error: string }
  nav: {
    dashboard: string; clientes: string; proyectos: string; calendario: string
    equipo: string; gastos: string; reportes: string; configuracion: string; cerrarSesion: string
  }
  dashboard: {
    titulo: string; subtitulo: string; facturacionMes: string; gastosMes: string; cobradoMes: string
    utilidadNeta: string; proyectosActivos: string; resumenHoy: string; tareasPendientes: string
    eventosHoy: string; alertas: string; actividadReciente: string; proximasTareas: string
    sinTareasHoy: string; sinEventosHoy: string
  }
  clientes: {
    titulo: string; subtitulo: string; nuevoCliente: string; editarCliente: string
    nombre: string; pagoMensual: string; servicios: string; notas: string; color: string
    activo: string; inactivo: string; sinClientes: string; crearPrimerCliente: string
    detalle: string; gastos: string; proyectos: string; historial: string
    confirmarEliminar: string; eliminado: string; creado: string; actualizado: string
    pagoInvalido: string; duplicado: string; nombreRequerido: string
    registrarPago: string; ultimoPago: string; sinPagos: string; pagoRegistrado: string
  }
  proyectos: {
    titulo: string; subtitulo: string; nuevoProyecto: string; editarProyecto: string
    titulo_label: string; descripcion: string; cliente: string; sinCliente: string
    estado: string; prioridad: string; fechaInicio: string; fechaFin: string
    horasEstimadas: string; horasReales: string; pendiente: string; enProgreso: string
    revision: string; completado: string; baja: string; media: string; alta: string; urgente: string
    sinProyectos: string; crearPrimerProyecto: string; tareas: string; nuevaTarea: string
    arrastrarMover: string; confirmarEliminar: string; fechasInvalidas: string
    tituloRequerido: string; presupuestoSeccion: string; presupuesto: string; presupuestoInvalido: string
  }
  calendario: {
    titulo: string; subtitulo: string; conectarGoogle: string; desconectarGoogle: string
    conectarDescripcion: string; nuevoEvento: string; editarEvento: string
    titulo_label: string; descripcion: string; fechaInicio: string; fechaFin: string
    todoDia: string; cliente: string; sinCliente: string; recordatorio: string
    minutos: string; horas: string; dia: string; semana: string; mes: string
    sinEventos: string; hoy: string; eventoCreado: string; eventoActualizado: string
    confirmarEliminar: string; sincronizar: string
  }
  equipo: {
    titulo: string; subtitulo: string; nuevoColaborador: string; editarColaborador: string
    nombre: string; rol: string; tarifa: string; tipoTarifa: string; email: string
    notas: string; porVideo: string; porSesion: string; fijo: string
    invitar: string; invitacionEnviada: string; sinColaboradores: string
    invitacionesPendientes: string; sinInvitaciones: string; expira: string; expirada: string
    cancelarInvitacion: string; emailInvalido: string
    crearPrimerColaborador: string; confirmarEliminar: string
  }
  gastos: {
    titulo: string; subtitulo: string; nuevoGasto: string; editarGasto: string
    concepto: string; monto: string; categoria: string; cliente: string; sinCliente: string
    fecha: string; comprobante: string; subirComprobante: string; notas: string
    produccion: string; pauta: string; herramientas: string; viaticos: string; otro: string
    totalGastos: string; porCategoria: string; exportar: string; sinGastos: string
    crearPrimerGasto: string; confirmarEliminar: string; eliminado: string
    montoInvalido: string; fechaRequerida: string
  }
  importar: {
    titulo: string; subtitulo: string; seleccionar: string; arrastrar: string
    instrucciones: string; colNombre: string; colPago: string; colServicios: string
    vistaPrevia: string; filas: string; importar: string; clientesImportados: string
    errorNombre: string; errorSinFilas: string; errorParseo: string
  }
  reportes: {
    titulo: string; subtitulo: string; ingresosVsGastos: string; porCliente: string; cobrado: string
    porCategoria: string; tendenciaMensual: string; topGastos: string; resumen: string
    mesActual: string; mesAnterior: string; variacion: string; sinDatos: string
    generarReporte: string; exportarPDF: string; exportarCSV: string
  }
  configuracion: {
    titulo: string; subtitulo: string; perfil: string; notificaciones: string
    temas: string; idioma: string; calendario: string; googleCalendar: string
    reportesBugs: string
    conectar: string; desconectar: string; conectado: string; noConectado: string
    notificacionesPopup: string; notificacionesEmail: string; notificacionesAmbas: string
    sinNotificaciones: string; modoClaro: string; modoOscuro: string; modoNegro: string
    temaSistema: string; temaOscuroDesc: string; temaClaroDesc: string; temaSistemaDesc: string
    español: string; inglés: string; guardado: string
    menuOrden: string
  }
  bugs: {
    reportar: string; reportado: string; descripcion: string; placeholder: string
    enviar: string; sinReportes: string; estadoNuevo: string; estadoRevision: string
    estadoResuelto: string; estadoCerrado: string; actualizado: string
  }
  tour: {
    bienvenido: string; introDesc: string; comenzar: string; saltar: string
    siguiente: string; anterior: string; terminar: string; cerrar: string
    ayuda: string; ayudaLabel: string; noMostrar: string; reintentar: string
    pasos: {
      title: string; desc: string; tip: string
    }[]
  }
  common: {
    guardar: string; cancelar: string; eliminar: string; editar: string; crear: string
    buscar: string; filtrar: string; limpiar: string; cargarMas: string; cargando: string
    sinResultados: string; error: string; exito: string; confirmar: string; si: string; no: string
    todas: string; todos: string; mes: string; semana: string; dia: string; año: string
    pesos: string; fecha: string; cliente: string; collaborators: string
  }
}

const es: Translations = {
  app: { name: 'Metrik·Lab', tagline: 'Panel interno · confidencial' },
  auth: {
    loginTitle: 'Bienvenido a Metrik·Lab',
    loginSubtitle: 'Tu panel de gestión integral',
    loginButton: 'Continuar con Google',
    loggingIn: 'Iniciando sesión...',
    error: 'Error al iniciar sesión. Intenta de nuevo.'
  },
  nav: {
    dashboard: 'Dashboard', clientes: 'Clientes', proyectos: 'Proyectos',
    calendario: 'Calendario', equipo: 'Equipo', gastos: 'Gastos',
    reportes: 'Reportes', configuracion: 'Configuración', cerrarSesion: 'Cerrar sesión'
  },
  dashboard: {
    titulo: 'Vista de hoy', subtitulo: 'Resumen de tu día',
    facturacionMes: 'Facturación del mes', gastosMes: 'Gastos del mes', cobradoMes: 'Cobrado del mes',
    utilidadNeta: 'Margen operativo', proyectosActivos: 'Proyectos activos',
    resumenHoy: 'Resumen del día', tareasPendientes: 'Tareas pendientes',
    eventosHoy: 'Eventos de hoy', alertas: 'Alertas',
    actividadReciente: 'Actividad reciente', proximasTareas: 'Próximas tareas',
    sinTareasHoy: 'No hay tareas pendientes para hoy', sinEventosHoy: 'No hay eventos programados para hoy'
  },
  clientes: {
    titulo: 'Clientes', subtitulo: 'Gestiona tu cartera de clientes',
    nuevoCliente: 'Nuevo cliente', editarCliente: 'Editar cliente',
    nombre: 'Nombre', pagoMensual: 'Pago mensual', servicios: 'Servicios',
    notas: 'Notas', color: 'Color', activo: 'Activo', inactivo: 'Inactivo',
    sinClientes: 'Aún no tienes clientes', crearPrimerCliente: 'Crea tu primer cliente para comenzar',
    detalle: 'Detalle', gastos: 'Gastos', proyectos: 'Proyectos', historial: 'Historial',
    confirmarEliminar: '¿Eliminar este cliente?', eliminado: 'Cliente eliminado',
    pagoInvalido: 'El pago mensual no puede ser negativo', duplicado: 'Ya existe un cliente con ese nombre',
    nombreRequerido: 'Escribe el nombre del cliente',
    registrarPago: 'Registrar pago', ultimoPago: 'Último pago', sinPagos: 'Sin pagos', pagoRegistrado: 'Pago registrado',
    creado: 'Cliente creado', actualizado: 'Cliente actualizado'
  },
  proyectos: {
    titulo: 'Proyectos', subtitulo: 'Gestiona tus proyectos y tareas',
    nuevoProyecto: 'Nuevo proyecto', editarProyecto: 'Editar proyecto',
    titulo_label: 'Título', descripcion: 'Descripción', cliente: 'Cliente',
    sinCliente: 'Sin cliente', estado: 'Estado', prioridad: 'Prioridad',
    fechaInicio: 'Fecha inicio', fechaFin: 'Fecha fin',
    horasEstimadas: 'Horas estimadas', horasReales: 'Horas reales',
    pendiente: 'Pendiente', enProgreso: 'En progreso', revision: 'Revisión', completado: 'Completado',
    baja: 'Baja', media: 'Media', alta: 'Alta', urgente: 'Urgente',
    sinProyectos: 'Aún no tienes proyectos', crearPrimerProyecto: 'Crea tu primer proyecto',
    tareas: 'Tareas', nuevaTarea: 'Nueva tarea',
    arrastrarMover: 'Arrastra para mover', confirmarEliminar: '¿Eliminar este proyecto?',
    fechasInvalidas: 'La fecha de fin no puede ser anterior al inicio',
    tituloRequerido: 'Escribe un título para continuar',
    presupuestoSeccion: 'Presupuesto y tiempos',
    presupuesto: 'Presupuesto ($)',
    presupuestoInvalido: 'El presupuesto debe ser un número válido'
  },
  calendario: {
    titulo: 'Calendario', subtitulo: 'Organiza tu tiempo y eventos',
    conectarGoogle: 'Conectar Google Calendar', desconectarGoogle: 'Desconectar',
    conectarDescripcion: 'Sincroniza tu calendario de Google para ver todos tus eventos en un solo lugar',
    sincronizar: 'Sincronizar',
    nuevoEvento: 'Nuevo evento', editarEvento: 'Editar evento',
    titulo_label: 'Título', descripcion: 'Descripción', fechaInicio: 'Fecha y hora inicio',
    fechaFin: 'Fecha y hora fin', todoDia: 'Todo el día', cliente: 'Cliente',
    sinCliente: 'Sin cliente', recordatorio: 'Recordatorio', minutos: 'minutos', horas: 'horas', dia: 'Día',
    semana: 'Semana', mes: 'Mes', sinEventos: 'No hay eventos', hoy: 'Hoy',
    eventoCreado: 'Evento creado', eventoActualizado: 'Evento actualizado',
    confirmarEliminar: '¿Eliminar este evento?'
  },
  equipo: {
    titulo: 'Equipo', subtitulo: 'Gestiona tus colaboradores',
    nuevoColaborador: 'Nuevo colaborador', editarColaborador: 'Editar colaborador',
    nombre: 'Nombre', rol: 'Rol', tarifa: 'Tarifa', tipoTarifa: 'Tipo de tarifa',
    email: 'Email', notas: 'Notas', porVideo: 'Por video', porSesion: 'Por sesión', fijo: 'Fijo',
    invitar: 'Invitar colaborador', invitacionEnviada: 'Invitación enviada',
    invitacionesPendientes: 'Invitaciones pendientes', sinInvitaciones: 'No hay invitaciones pendientes',
    expira: 'Expira', expirada: 'Expirada', cancelarInvitacion: 'Cancelar invitación', emailInvalido: 'Ingresa un email válido',
    sinColaboradores: 'Aún no tienes colaboradores',
    crearPrimerColaborador: 'Agrega tu primer colaborador',
    confirmarEliminar: '¿Eliminar este colaborador?'
  },
  gastos: {
    titulo: 'Gastos', subtitulo: 'Controla tus gastos por categoría',
    nuevoGasto: 'Nuevo gasto', editarGasto: 'Editar gasto',
    concepto: 'Concepto', monto: 'Monto', categoria: 'Categoría',
    cliente: 'Cliente', sinCliente: 'Sin cliente', fecha: 'Fecha',
    comprobante: 'Comprobante', subirComprobante: 'Subir comprobante', notas: 'Notas',
    produccion: 'Producción', pauta: 'Pauta', herramientas: 'Herramientas',
    viaticos: 'Viáticos', otro: 'Otro', totalGastos: 'Total gastos',
    porCategoria: 'Por categoría', exportar: 'Exportar', sinGastos: 'Aún no tienes gastos',
    crearPrimerGasto: 'Registra tu primer gasto', confirmarEliminar: '¿Eliminar este gasto?',
    montoInvalido: 'Ingresa un monto mayor a 0', fechaRequerida: 'La fecha es obligatoria',
    eliminado: 'Gasto eliminado'
  },
  importar: {
    titulo: 'Importar clientes', subtitulo: 'Carga masiva de clientes desde un archivo CSV',
    seleccionar: 'Seleccionar archivo CSV', arrastrar: 'o arrastra y suelta aquí',
    instrucciones: 'Sube un archivo CSV con las siguientes columnas:',
    colNombre: 'Nombre del cliente (requerido)', colPago: 'Pago mensual en COP',
    colServicios: 'Servicios separados por punto y coma (;)',
    vistaPrevia: 'Vista previa', filas: 'filas', importar: 'Importar',
    clientesImportados: 'clientes importados',
    errorNombre: 'El CSV debe incluir una columna "nombre"',
    errorSinFilas: 'No se encontraron filas válidas en el CSV',
    errorParseo: 'Error al parsear el CSV'
  },
  reportes: {
    titulo: 'Reportes', subtitulo: 'Análisis financiero de tu negocio',
    ingresosVsGastos: 'Ingresos vs Gastos', porCliente: 'Por cliente', cobrado: 'Cobrado',
    porCategoria: 'Por categoría', tendenciaMensual: 'Tendencia mensual',
    topGastos: 'Top gastos', resumen: 'Resumen',
    mesActual: 'Mes actual', mesAnterior: 'Mes anterior', variacion: 'Variación',
    sinDatos: 'No hay datos suficientes para generar reportes',
    generarReporte: 'Generar reporte', exportarPDF: 'Exportar PDF', exportarCSV: 'Exportar CSV'
  },
  configuracion: {
    titulo: 'Configuración', subtitulo: 'Personaliza tu experiencia',
    perfil: 'Perfil', notificaciones: 'Notificaciones', temas: 'Temas',
    reportesBugs: 'Reportes de bugs',
    idioma: 'Idioma', calendario: 'Calendario', googleCalendar: 'Google Calendar',
    conectar: 'Conectar', desconectar: 'Desconectar', conectado: 'Conectado', noConectado: 'No conectado',
    notificacionesPopup: 'En la página', notificacionesEmail: 'Por correo',
    notificacionesAmbas: 'Ambas',     sinNotificaciones: 'Sin notificaciones',
    modoClaro: 'Claro', modoOscuro: 'Oscuro', modoNegro: 'Negro',
    temaSistema: 'Sistema', temaOscuroDesc: 'Studio Noir para la noche', temaClaroDesc: 'Papel brillante y limpio', temaSistemaDesc: 'Sigue la configuración de tu dispositivo',
    español: 'Español', inglés: 'English', guardado: 'Guardado',
    menuOrden: 'Orden del menú lateral'
  },
  bugs: {
    reportar: 'Reportar un bug', reportado: 'Bug reportado, ¡gracias!', descripcion: '¿Qué pasó?',
    placeholder: 'Describe el problema: qué hiciste, qué esperabas y qué pasó…',
    enviar: 'Enviar reporte', sinReportes: 'No hay reportes de bugs',
    estadoNuevo: 'Nuevo', estadoRevision: 'En revisión', estadoResuelto: 'Resuelto', estadoCerrado: 'Cerrado',
    actualizado: 'Reporte actualizado'
  },
  tour: {
    bienvenido: '¡Bienvenido a Metrik·Lab!',
    introDesc: 'Te damos un recorrido rápido por tu panel para que saques el máximo provecho. Es solo un momento, y puedes volver a abrirlo cuando quieras desde el botón de ayuda.',
    comenzar: 'Comenzar recorrido',
    saltar: 'No, gracias',
    siguiente: 'Siguiente',
    anterior: 'Atrás',
    terminar: '¡Entendido!',
    cerrar: 'Cerrar',
    ayuda: 'Ayuda',
    ayudaLabel: 'Abrir guía de Metrik·Lab',
    noMostrar: 'No volver a mostrar',
    reintentar: 'Ya vi esto',
    pasos: [
      { title: 'Dashboard', desc: 'Vista del día: tus KPIs, la facturación y el cobrado del mes, tus tareas pendientes y los eventos de hoy de un vistazo.', tip: 'Observa tu "Utilidad neta" cada semana. Es la señal más clara de si tu negocio crece o solo factura.' },
      { title: 'Clientes', desc: 'Tu cartera: retención mensual, servicios y el último pago de cada cliente. Registra cobros desde aquí.', tip: 'Detecta quién es tu top 20% y ofréceles un plan anticipado. Retener clientes es la forma más barata de crecer.' },
      { title: 'Proyectos', desc: 'Organiza tu trabajo en un tablero: estados (pendiente, en progreso, completado), prioridades y tareas.', tip: 'Un proyecto "completado" + entrega a tiempo = la mejor publicidad que existe. Úsalo como caso de éxito.' },
      { title: 'Equipo', desc: 'Tus colaboradores, sus tarifas e invitaciones. Centraliza quién hace qué y cuánto cobra.', tip: 'Compara lo que cuesta tu equipo con lo que facturas: así sabes qué ofrecer sin dejar margen.' },
      { title: 'Calendario', desc: 'Agenda eventos, recuerdos y reuniones. Conéctalo con Google Calendar para tenerlo todo en un solo lugar.', tip: 'Agenda un "recordatorio de cobro" 24h antes de cada reunión. Cobrar a tiempo cuida la relación con el cliente.' },
      { title: 'Gastos', desc: 'Registra cada gasto por categoría (producción, pauta, herramientas) para que el margen sea real.', tip: 'Vuelve a cobrar lo que gastas en pauta: traslada ese costo al cliente y tu margen se mantiene sano.' },
      { title: 'Reportes', desc: 'Ingresos vs gastos, cobrado, top de gastos y tendencia mensual. Decide con datos, no con intuición.', tip: 'Revisa la tendencia de ingresos de 3 meses. Si baja, es momento de lanzar una oferta a tus mejores clientes.' },
      { title: 'Importar', desc: '¿Ya tienes clientes en un CSV? Cárgalos en masa con una sola acción.', tip: 'Importa tu cartera anterior y recupera clientes inactivos: reactivar cuesta menos que conseguir uno nuevo.' }
    ]
  },
  common: {
    guardar: 'Guardar', cancelar: 'Cancelar', eliminar: 'Eliminar', editar: 'Editar',
    crear: 'Crear', buscar: 'Buscar', filtrar: 'Filtrar', limpiar: 'Limpiar',
    cargarMas: 'Cargar más', cargando: 'Cargando...', sinResultados: 'Sin resultados',
    error: 'Error', exito: 'Éxito', confirmar: 'Confirmar', si: 'Sí', no: 'No',
    todas: 'Todas', todos: 'Todos', mes: 'Mes', semana: 'Semana', dia: 'Día', año: 'Año',
    pesos: 'COP', fecha: 'Fecha', cliente: 'Cliente', collaborators: 'Colaboradores'
  }
}

const en: Translations = {
  app: { name: 'Metrik·Lab', tagline: 'Internal panel · confidential' },
  auth: {
    loginTitle: 'Welcome to Metrik·Lab',
    loginSubtitle: 'Your comprehensive management dashboard',
    loginButton: 'Continue with Google',
    loggingIn: 'Signing in...',
    error: 'Sign in error. Please try again.'
  },
  nav: {
    dashboard: 'Dashboard', clientes: 'Clients', proyectos: 'Projects',
    calendario: 'Calendar', equipo: 'Team', gastos: 'Expenses',
    reportes: 'Reports', configuracion: 'Settings', cerrarSesion: 'Sign out'
  },
  dashboard: {
    titulo: 'Today', subtitulo: 'Your day at a glance',
    facturacionMes: 'Monthly revenue', gastosMes: 'Monthly expenses', cobradoMes: 'Collected this month',
    utilidadNeta: 'Operating margin', proyectosActivos: 'Active projects',
    resumenHoy: "Today's summary", tareasPendientes: 'Pending tasks',
    eventosHoy: "Today's events", alertas: 'Alerts',
    actividadReciente: 'Recent activity', proximasTareas: 'Upcoming tasks',
    sinTareasHoy: 'No pending tasks for today', sinEventosHoy: 'No events scheduled for today'
  },
  clientes: {
    titulo: 'Clients', subtitulo: 'Manage your client portfolio',
    nuevoCliente: 'New client', editarCliente: 'Edit client',
    nombre: 'Name', pagoMensual: 'Monthly payment', servicios: 'Services',
    notas: 'Notes', color: 'Color', activo: 'Active', inactivo: 'Inactive',
    sinClientes: 'No clients yet', crearPrimerCliente: 'Create your first client to get started',
    detalle: 'Details', gastos: 'Expenses', proyectos: 'Projects', historial: 'History',
    confirmarEliminar: 'Delete this client?', eliminado: 'Client deleted',
    pagoInvalido: 'Monthly payment cannot be negative', duplicado: 'A client with that name already exists',
    nombreRequerido: 'Write the client name',
    registrarPago: 'Record payment', ultimoPago: 'Last payment', sinPagos: 'No payments', pagoRegistrado: 'Payment recorded',
    creado: 'Client created', actualizado: 'Client updated'
  },
  proyectos: {
    titulo: 'Projects', subtitulo: 'Manage your projects and tasks',
    nuevoProyecto: 'New project', editarProyecto: 'Edit project',
    titulo_label: 'Title', descripcion: 'Description', cliente: 'Client',
    sinCliente: 'No client', estado: 'Status', prioridad: 'Priority',
    fechaInicio: 'Start date', fechaFin: 'End date',
    horasEstimadas: 'Estimated hours', horasReales: 'Actual hours',
    pendiente: 'Pending', enProgreso: 'In progress', revision: 'Review', completado: 'Completed',
    baja: 'Low', media: 'Medium', alta: 'High', urgente: 'Urgent',
    sinProyectos: 'No projects yet', crearPrimerProyecto: 'Create your first project',
    tareas: 'Tasks', nuevaTarea: 'New task',
    arrastrarMover: 'Drag to move', confirmarEliminar: 'Delete this project?',
    fechasInvalidas: 'End date cannot be before start date',
    tituloRequerido: 'Write a title to continue',
    presupuestoSeccion: 'Budget and time',
    presupuesto: 'Budget ($)',
    presupuestoInvalido: 'Budget must be a valid number'
  },
  calendario: {
    titulo: 'Calendar', subtitulo: 'Organize your time and events',
    conectarGoogle: 'Connect Google Calendar', desconectarGoogle: 'Disconnect',
    conectarDescripcion: 'Sync your Google calendar to see all your events in one place',
    sincronizar: 'Sync',
    nuevoEvento: 'New event', editarEvento: 'Edit event',
    titulo_label: 'Title', descripcion: 'Description', fechaInicio: 'Start date & time',
    fechaFin: 'End date & time', todoDia: 'All day', cliente: 'Client',
    sinCliente: 'No client', recordatorio: 'Reminder', minutos: 'minutes', horas: 'hours', dia: 'Day',
    semana: 'Week', mes: 'Month', sinEventos: 'No events', hoy: 'Today',
    eventoCreado: 'Event created', eventoActualizado: 'Event updated',
    confirmarEliminar: 'Delete this event?'
  },
  equipo: {
    titulo: 'Team', subtitulo: 'Manage your collaborators',
    nuevoColaborador: 'New collaborator', editarColaborador: 'Edit collaborator',
    nombre: 'Name', rol: 'Role', tarifa: 'Rate', tipoTarifa: 'Rate type',
    email: 'Email', notas: 'Notes', porVideo: 'Per video', porSesion: 'Per session', fijo: 'Fixed',
    invitar: 'Invite collaborator', invitacionEnviada: 'Invitation sent',
    invitacionesPendientes: 'Pending invitations', sinInvitaciones: 'No pending invitations',
    expira: 'Expires', expirada: 'Expired', cancelarInvitacion: 'Cancel invitation', emailInvalido: 'Enter a valid email',
    sinColaboradores: 'No collaborators yet',
    crearPrimerColaborador: 'Add your first collaborator',
    confirmarEliminar: 'Delete this collaborator?'
  },
  gastos: {
    titulo: 'Expenses', subtitulo: 'Track expenses by category',
    nuevoGasto: 'New expense', editarGasto: 'Edit expense',
    concepto: 'Concept', monto: 'Amount', categoria: 'Category',
    cliente: 'Client', sinCliente: 'No client', fecha: 'Date',
    comprobante: 'Receipt', subirComprobante: 'Upload receipt', notas: 'Notes',
    produccion: 'Production', pauta: 'Ads', herramientas: 'Tools',
    viaticos: 'Travel', otro: 'Other', totalGastos: 'Total expenses',
    porCategoria: 'By category', exportar: 'Export', sinGastos: 'No expenses yet',
    crearPrimerGasto: 'Record your first expense', confirmarEliminar: 'Delete this expense?',
    montoInvalido: 'Enter an amount greater than 0', fechaRequerida: 'Date is required',
    eliminado: 'Expense deleted'
  },
  importar: {
    titulo: 'Import clients', subtitulo: 'Bulk import clients from a CSV file',
    seleccionar: 'Select CSV file', arrastrar: 'or drag and drop here',
    instrucciones: 'Upload a CSV file with the following columns:',
    colNombre: 'Client name (required)', colPago: 'Monthly payment in COP',
    colServicios: 'Services separated by semicolon (;)',
    vistaPrevia: 'Preview', filas: 'rows', importar: 'Import',
    clientesImportados: 'clients imported',
    errorNombre: 'CSV must include a "nombre" column',
    errorSinFilas: 'No valid rows found in the CSV',
    errorParseo: 'Error parsing CSV'
  },
  reportes: {
    titulo: 'Reports', subtitulo: 'Financial analysis of your business',
    ingresosVsGastos: 'Income vs Expenses', porCliente: 'By client', cobrado: 'Collected',
    porCategoria: 'By category', tendenciaMensual: 'Monthly trend',
    topGastos: 'Top expenses', resumen: 'Summary',
    mesActual: 'Current month', mesAnterior: 'Previous month', variacion: 'Change',
    sinDatos: 'Not enough data to generate reports',
    generarReporte: 'Generate report', exportarPDF: 'Export PDF', exportarCSV: 'Export CSV'
  },
  configuracion: {
    titulo: 'Settings', subtitulo: 'Customize your experience',
    perfil: 'Profile', notificaciones: 'Notifications', temas: 'Themes',
    reportesBugs: 'Bug reports',
    idioma: 'Language', calendario: 'Calendar', googleCalendar: 'Google Calendar',
    conectar: 'Connect', desconectar: 'Disconnect', conectado: 'Connected', noConectado: 'Not connected',
    notificacionesPopup: 'In-app', notificacionesEmail: 'Email',
    notificacionesAmbas: 'Both',     sinNotificaciones: 'No notifications',
    modoClaro: 'Light', modoOscuro: 'Dark', modoNegro: 'Black',
    temaSistema: 'System', temaOscuroDesc: 'Studio Noir for the night', temaClaroDesc: 'Bright, crisp paper', temaSistemaDesc: 'Follows your device setting',
    español: 'Español', inglés: 'English', guardado: 'Saved',
    menuOrden: 'Sidebar menu order'
  },
  bugs: {
    reportar: 'Report a bug', reportado: 'Bug reported, thanks!', descripcion: 'What happened?',
    placeholder: 'Describe the issue: what you did, what you expected and what happened…',
    enviar: 'Send report', sinReportes: 'No bug reports',
    estadoNuevo: 'New', estadoRevision: 'In review', estadoResuelto: 'Resolved', estadoCerrado: 'Closed',
    actualizado: 'Report updated'
  },
  tour: {
    bienvenido: 'Welcome to Metrik·Lab!',
    introDesc: 'Take a quick tour of your dashboard to get the most out of it. It only takes a moment, and you can reopen it anytime from the help button.',
    comenzar: 'Start tour',
    saltar: 'No, thanks',
    siguiente: 'Next',
    anterior: 'Back',
    terminar: 'Got it!',
    cerrar: 'Close',
    ayuda: 'Help',
    ayudaLabel: 'Open Metrik·Lab guide',
    noMostrar: "Don't show again",
    reintentar: 'Already seen this',
    pasos: [
      { title: 'Dashboard', desc: 'Your day at a glance: KPIs, monthly invoicing and collections, pending tasks and today\'s events in a single view.', tip: 'Watch your "Net profit" weekly. It\'s the clearest signal of whether your business is growing or just billing.' },
      { title: 'Clients', desc: 'Your portfolio: monthly retainer, services and each client\'s last payment. Record collections right from here.', tip: 'Spot your top 20% and offer them a retained plan. Retaining clients is the cheapest way to grow.' },
      { title: 'Projects', desc: 'Organize your work on a board: statuses (pending, in progress, completed), priorities and tasks.', tip: 'A "completed" project delivered on time is the best advertising there is. Use it as a success story.' },
      { title: 'Team', desc: 'Your collaborators, their rates and invitations. Centralize who does what and what they charge.', tip: 'Compare what your team costs vs what you bill: that\'s how you price offers without killing your margin.' },
      { title: 'Calendar', desc: 'Schedule events, reminders and meetings. Connect Google Calendar to have everything in one place.', tip: 'Schedule a "payment reminder" 24h before each meeting. Billing on time keeps clients happy.' },
      { title: 'Expenses', desc: 'Record every expense by category (production, ads, tools) so your margin is real.', tip: 'Pass your ad spend on to the client: transfer that cost and keep your margin healthy.' },
      { title: 'Reports', desc: 'Income vs expenses, collections, top expenses and monthly trend. Decide with data, not intuition.', tip: 'Check the 3-month revenue trend. If it drops, run an offer to your best clients.' },
      { title: 'Import', desc: 'Already have clients in a CSV? Bulk-load them with a single action.', tip: 'Import your past portfolio and reactivate inactive clients: bringing one back costs less than finding a new one.' }
    ]
  },
  common: {
    guardar: 'Save', cancelar: 'Cancel', eliminar: 'Delete', editar: 'Edit',
    crear: 'Create', buscar: 'Search', filtrar: 'Filter', limpiar: 'Clear',
    cargarMas: 'Load more', cargando: 'Loading...', sinResultados: 'No results',
    error: 'Error', exito: 'Success', confirmar: 'Confirm', si: 'Yes', no: 'No',
    todas: 'All', todos: 'All', mes: 'Month', semana: 'Week', dia: 'Day', año: 'Year',
    pesos: 'COP', fecha: 'Date', cliente: 'Client', collaborators: 'Collaborators'
  }
}

export const translations: Record<Locale, Translations> = { es, en }
