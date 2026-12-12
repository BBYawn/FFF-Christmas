import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import type { Me } from '../lib/types'

const STORAGE_KEY = 'fff-christmas-session'

export interface Session {
  token: string | null
  me: Me | null
  loading: boolean
  signIn: (token: string) => void
  signOut: () => void
}

export function useSession(): Session {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY))
  const [me, setMe] = useState<Me | null>(null)
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem(STORAGE_KEY)))

  useEffect(() => {
    if (!token) {
      setMe(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    api
      .whoami(token)
      .then((user) => {
        if (!cancelled) setMe(user)
      })
      .catch((err: Error) => {
        if (cancelled) return
        if (/session/i.test(err.message)) {
          localStorage.removeItem(STORAGE_KEY)
          setToken(null)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const signIn = useCallback((newToken: string) => {
    localStorage.setItem(STORAGE_KEY, newToken)
    setToken(newToken)
  }, [])

  const signOut = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setToken(null)
    setMe(null)
  }, [])

  return { token, me, loading, signIn, signOut }
}
