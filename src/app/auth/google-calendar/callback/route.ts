import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const error = searchParams.get('error')

  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID || process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET

  if (error) {
    // Surface the OAuth error so the user knows exactly what failed (common:
    // "invalid_request" = missing/mismatched redirect URI on Google Cloud).
    const desc = searchParams.get('error_description') ?? error
    return NextResponse.redirect(`${origin}/dashboard/calendario?gc=error&gc_msg=${encodeURIComponent(desc)}`)
  }
  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/dashboard/calendario?gc=unconfigured`)
  }

  const redirectUri = `${origin}/auth/google-calendar/callback`

  // Exchange authorization code for tokens
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  const tokens = await tokenRes.json()
  if (!tokens.access_token || !tokens.refresh_token) {
    return NextResponse.redirect(`${origin}/dashboard/calendario?gc=error`)
  }

  // Fetch the connected Google account email
  let calendarEmail: string | null = null
  try {
    const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    })
    const info = await infoRes.json()
    calendarEmail = info.email ?? null
  } catch {
    // non-fatal
  }

  // Persist tokens for the authenticated user
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.redirect(`${origin}/auth/login`)
  }

  const { error: upsertError } = await supabase.from('google_tokens').upsert(
    {
      owner_id: user.id,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000).toISOString(),
      scope: tokens.scope ?? null,
      calendar_email: calendarEmail,
    },
    { onConflict: 'owner_id' }
  )

  return NextResponse.redirect(
    `${origin}/dashboard/calendario?gc=${upsertError ? 'error' : 'connected'}`
  )
}
