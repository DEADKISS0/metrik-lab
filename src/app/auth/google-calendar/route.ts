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

  // Use the stable public URL (if set) as the OAuth origin, falling back to the
  // request origin. This keeps the redirect_uri identical between previews and
  // production so Google doesn't reject it with "invalid_request".
  const publicUrl = process.env.NEXT_PUBLIC_APP_URL
  let origin: string
  try {
    origin = publicUrl?.trim() ? new URL(publicUrl).origin : new URL(request.url).origin
  } catch {
    origin = new URL(request.url).origin
  }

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
