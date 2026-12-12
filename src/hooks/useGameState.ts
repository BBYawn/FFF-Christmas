import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { supabase, supabaseConfigured } from '../lib/supabase'
import type { Color, GameState, PickRow, PublicUser } from '../lib/types'

export interface GameData {
  users: PublicUser[]
  colors: Color[]
  game: GameState | null
  picks: PickRow[]
  loading: boolean
  error: string | null
}

type Table = 'game_state' | 'pick_order' | 'colors'

export function useGameState(): GameData {
  const [users, setUsers] = useState<PublicUser[]>([])
  const [colors, setColors] = useState<Color[]>([])
  const [game, setGame] = useState<GameState | null>(null)
  const [picks, setPicks] = useState<PickRow[]>([])
  const [loading, setLoading] = useState(supabaseConfigured)
  const [error, setError] = useState<string | null>(null)

  // Request counters so a slow, older response never overwrites a newer one.
  const seq = useRef<Record<Table, number>>({ game_state: 0, pick_order: 0, colors: 0 })

  useEffect(() => {
    if (!supabaseConfigured) return
    let disposed = false

    const loaders: Record<Table, () => Promise<void>> = {
      game_state: async () => {
        const id = ++seq.current.game_state
        const data = await api.getGameState()
        if (!disposed && id === seq.current.game_state) setGame(data)
      },
      pick_order: async () => {
        const id = ++seq.current.pick_order
        const data = await api.getPickOrder()
        if (!disposed && id === seq.current.pick_order) setPicks(data)
      },
      colors: async () => {
        const id = ++seq.current.colors
        const data = await api.listColors()
        if (!disposed && id === seq.current.colors) setColors(data)
      },
    }

    const refreshAll = async () => {
      try {
        const [userList] = await Promise.all([
          api.listUsers(),
          loaders.game_state(),
          loaders.pick_order(),
          loaders.colors(),
        ])
        if (!disposed) {
          setUsers(userList)
          setError(null)
        }
      } catch (err) {
        if (!disposed) setError((err as Error).message)
      }
    }

    // Bursts of row changes (e.g. a whole pick order being inserted) collapse into one fetch.
    const timers: Partial<Record<Table, ReturnType<typeof setTimeout>>> = {}
    const schedule = (table: Table) => {
      clearTimeout(timers[table])
      timers[table] = setTimeout(() => {
        loaders[table]().catch((err: Error) => !disposed && setError(err.message))
      }, 80)
    }

    refreshAll().finally(() => !disposed && setLoading(false))

    const channel = supabase
      .channel('fff-game')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'game_state' }, () => schedule('game_state'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pick_order' }, () => schedule('pick_order'))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'colors' }, () => schedule('colors'))
      .subscribe((status) => {
        // Re-sync after (re)connecting in case events were missed while offline.
        if (status === 'SUBSCRIBED') refreshAll()
      })

    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshAll()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      disposed = true
      Object.values(timers).forEach(clearTimeout)
      document.removeEventListener('visibilitychange', onVisible)
      supabase.removeChannel(channel)
    }
  }, [])

  return { users, colors, game, picks, loading, error }
}
