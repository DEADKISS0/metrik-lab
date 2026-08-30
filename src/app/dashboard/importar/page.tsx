'use client'

import { useState, useRef, useEffect } from 'react'
import { useApp } from '@/contexts/AppContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { slugify } from '@/lib/utils'
import { PageHeader } from '@/components/shared/page-header'
import { Button } from '@/components/ui/button'
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

type ParsedRow = {
  nombre: string
  pago_mensual: number
  servicios: string[]
}

/** Colombian-style amount: "1500000", "1.500.000" → 1500000. Invalid → 0. */
function parseMonto(raw: string): number {
  const t = raw.trim()
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''))
  const n = Number(t)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/**
 * Minimal but correct CSV parser: handles quoted fields with commas,
 * escaped quotes (""), BOM, CRLF and empty lines.
 */
function parseCSV(text: string, errorNombre: string): ParsedRow[] {
  const clean = text.replace(/^\uFEFF/, '')
  const records: string[][] = []
  let field = ''
  let record: string[] = []
  let inQuotes = false

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') { field += '"'; i++ } else inQuotes = false
      } else field += ch
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      record.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i++
      record.push(field)
      field = ''
      if (record.some((c) => c.trim() !== '')) records.push(record)
      record = []
    } else {
      field += ch
    }
  }
  record.push(field)
  if (record.some((c) => c.trim() !== '')) records.push(record)

  if (records.length < 2) return []

  const header = records[0].map((h) => h.trim().toLowerCase())
  const nombreIdx = header.indexOf('nombre')
  const pagoIdx = header.indexOf('pago_mensual')
  const serviciosIdx = header.indexOf('servicios')
  if (nombreIdx === -1) throw new Error(errorNombre)

  return records
    .slice(1)
    .map((cols) => ({
      nombre: (cols[nombreIdx] ?? '').trim(),
      pago_mensual: pagoIdx >= 0 ? parseMonto(cols[pagoIdx] ?? '') : 0,
      servicios: serviciosIdx >= 0
        ? (cols[serviciosIdx] ?? '').split(';').map((s) => s.trim()).filter(Boolean)
        : [],
    }))
    .filter((row) => row.nombre)
}

const DEFAULT_COLORS = ['#8b5cf6', '#ec4899', '#6366f1', '#14b8a6', '#f59e0b', '#2f7d5b', '#e0603a', '#c99a2e']

export default function ImportarPage() {
  const { t } = useApp()
  const { user } = useAuth()
  const supabase = createClient()
  const fileRef = useRef<HTMLInputElement>(null)

  const [preview, setPreview] = useState<ParsedRow[]>([])
  const [importing, setImporting] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)

  // Prevent the browser from navigating away when a file is dropped outside the dropzone
  useEffect(() => {
    const prevent = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', prevent)
    window.addEventListener('drop', prevent)
    return () => {
      window.removeEventListener('dragover', prevent)
      window.removeEventListener('drop', prevent)
    }
  }, [])

  const handleFile = (file: File) => {
    setParseError(null)
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string
        const rows = parseCSV(text, t.importar.errorNombre)
        if (!rows.length) {
          setParseError(t.importar.errorSinFilas)
          setPreview([])
          return
        }
        setPreview(rows)
      } catch (err) {
        setParseError(err instanceof Error ? err.message : t.importar.errorParseo)
        setPreview([])
      }
    }
    reader.onerror = () => {
      setParseError(t.importar.errorParseo)
      setPreview([])
    }
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleImport = async () => {
    if (!user?.id || !preview.length) return
    setImporting(true)
    try {
      // Seed slug dedupe with slugs that already exist in the DB so a
      // re-import (or a name that slugifies identically) doesn't fail the batch
      const { data: existentes } = await supabase
        .from('clientes')
        .select('slug')
        .eq('owner_id', user.id)
      const used = new Set((existentes ?? []).map((c) => c.slug).filter(Boolean) as string[])

      const inserts = preview.map((row, i) => {
        let slug = slugify(row.nombre) || `cliente-${i + 1}`
        const base = slug
        let n = 2
        while (used.has(slug)) slug = `${base}-${n++}`
        used.add(slug)
        return {
          owner_id: user.id,
          nombre: row.nombre,
          slug,
          pago_mensual: row.pago_mensual,
          servicios: row.servicios,
          color: DEFAULT_COLORS[i % DEFAULT_COLORS.length],
          activo: true,
        }
      })

      const { error } = await supabase.from('clientes').insert(inserts)
      if (error) throw error

      toast.success(`${preview.length} ${t.importar.clientesImportados}`)
      setPreview([])
      if (fileRef.current) fileRef.current.value = ''
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t.common.error)
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={t.importar.titulo} subtitle={t.importar.subtitulo} />

      {/* Instructions */}
      <div className="glass-panel rounded-2xl p-6">
        <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          {t.importar.instrucciones}
        </h2>
        <div className="space-y-3 text-sm text-muted-foreground">
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li><code className="text-primary">nombre</code> — {t.importar.colNombre}</li>
            <li><code className="text-primary">pago_mensual</code> — {t.importar.colPago}</li>
            <li><code className="text-primary">servicios</code> — {t.importar.colServicios}</li>
          </ul>
          <div className="mt-4 p-3 rounded-xl bg-muted/30 font-mono text-xs">
            nombre,pago_mensual,servicios<br />
            Numa,1500000,Copywriting;Grabación;Pauta<br />
            Sátiro,500000,Pauta
          </div>
        </div>
      </div>

      {/* Upload */}
      <div className="glass-panel rounded-2xl p-6">
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleFile(file)
          }}
        />
        <div
          className="border-2 border-dashed border-primary/30 rounded-2xl p-12 text-center hover:border-primary/50 transition-colors cursor-pointer"
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <Upload className="h-10 w-10 text-primary mx-auto mb-4" />
          <p className="font-medium">{t.importar.seleccionar}</p>
          <p className="text-sm text-muted-foreground mt-1">{t.importar.arrastrar}</p>
        </div>

        {parseError && (
          <div className="flex items-center gap-2 mt-4 p-3 rounded-xl bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {parseError}
          </div>
        )}
      </div>

      {/* Preview */}
      {preview.length > 0 && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-border/50 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {t.importar.vistaPrevia} ({preview.length} {t.importar.filas})
            </h2>
            <Button onClick={handleImport} disabled={importing}>
              {importing ? t.common.cargando : `${t.importar.importar} ${preview.length}`}
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.clientes.nombre}</th>
                  <th className="text-right p-4 text-xs font-medium text-muted-foreground">{t.clientes.pagoMensual}</th>
                  <th className="text-left p-4 text-xs font-medium text-muted-foreground">{t.clientes.servicios}</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={`${row.nombre}-${i}`} className="border-b border-border/30 last:border-0">
                    <td className="p-4 text-sm font-medium">{row.nombre}</td>
                    <td className="p-4 text-sm font-mono text-right">${row.pago_mensual.toLocaleString('es-CO')}</td>
                    <td className="p-4 text-sm text-muted-foreground">{row.servicios.join(', ') || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
