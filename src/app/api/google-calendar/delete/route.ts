import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getGoogleTokenForUser, deleteFromGoogle } from '@/lib/google-calendar'

export async function POST(request: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let googleEventId: string | undefined
  try {
    const body = await request.json()
    googleEventId = body.google_event_id
  } catch {
    return NextResponse.json({ error: 'bad_request' }, { status: 400 })
  }

  if (!googleEventId) {
    return NextResponse.json({ error: 'no_google_event_id' }, { status: 400 })
  }

  const ctx = await getGoogleTokenForUser()
  if (!ctx) {
    return NextResponse.json({ error: 'not_connected' }, { status: 400 })
  }

  try {
    const res = await deleteFromGoogle(supabase, ctx.token, googleEventId)
    if (!res.ok) {
      // 404 = ya no existe en Google; no lo tratamos como error.
      if (res.status !== 404) {
        return NextResponse.json({ error: 'google_delete_failed' }, { status: 502 })
      }
    }
    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json({ error: 'google_delete_failed' }, { status: 502 })
  }
}
