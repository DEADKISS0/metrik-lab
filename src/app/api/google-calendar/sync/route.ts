import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGoogleTokenForUser, syncFromGoogle, syncToGoogle } from '@/lib/google-calendar'

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const ctx = await getGoogleTokenForUser()
  if (!ctx) {
    return NextResponse.json({ error: 'not_connected' }, { status: 400 })
  }

  try {
    // Bidireccional: primero subimos lo local nuevo a Google, luego bajamos lo de Google.
    const up = await syncToGoogle(supabase, ctx, user.id)
    const down = await syncFromGoogle(supabase, ctx, user.id)
    return NextResponse.json({ ok: true, uploaded: up.created, updated: up.updated, downloaded: down.created, synced: down.updated })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'sync_failed'
    return NextResponse.json({ error: msg }, { status: 502 })
  }
}
