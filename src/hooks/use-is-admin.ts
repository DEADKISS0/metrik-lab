'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'

/**
 * Whether the signed-in user has the `admin` role (defined in `profiles.rol`).
 * `loading` is true until the role is known, so the UI can hide admin-only
 * surfaces instead of flashing them.
 */
export function useIsAdmin() {
  const { user } = useAuth()
  const supabase = createClient()
  const [isAdmin, setIsAdmin] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let active = true
    if (!user?.id) return () => { active = false }
    void (async () => {
      const { data } = await supabase
        .from('profiles')
        .select('rol')
        .eq('id', user.id)
        .maybeSingle()
      if (!active) return
      setIsAdmin(data?.rol === 'admin')
      setLoaded(true)
    })()
    return () => {
      active = false
    }
  }, [user?.id, supabase])

  return { isAdmin, loading: !loaded }
}
