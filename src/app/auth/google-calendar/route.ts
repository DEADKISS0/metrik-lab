import { NextResponse } from 'next/server'

const SCOPES = ['https://www.googleapis.com/auth/calendar.events'].join(' ')

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID || process.env.GOOGLE_CLIENT_ID

  if (!clientId) {
    return new NextResponse(
      `Google Calendar no está configurado todavía.

Agrega estas variables de entorno (en .env.local y en Vercel):
  GOOGLE_CALENDAR_CLIENT_ID=...
  GOOGLE_CALENDAR_CLIENT_SECRET=...

Guía: https://console.cloud.google.com → Credenciales → OAuth Client → Web
  - URI de redirección: ${new URL(request.url).origin}/auth/google-calendar/callback`,
      { status: 500, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    )
  }

  const origin = new URL(request.url).origin
  const redirectUri = `${origin}/auth/google-calendar/callback`
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
  })

  return NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
}
