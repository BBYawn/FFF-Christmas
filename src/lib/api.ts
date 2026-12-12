import { supabase } from './supabase'
import type { Bid, Color, GameState, Me, PickRow, PublicUser } from './types'

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

async function select<T>(query: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return data as T
}

export const api = {
  listUsers: () => select<PublicUser[]>(supabase.from('public_users').select('*').order('id')),
  listColors: () => select<Color[]>(supabase.from('colors').select('*').order('sort_order')),
  getGameState: () => select<GameState>(supabase.from('game_state').select('*').eq('id', 1).single()),
  getPickOrder: () =>
    select<PickRow[]>(supabase.from('pick_order').select('*').order('sort_key').order('user_id')),

  loginStatus: (userId: number) => rpc<boolean>('login_status', { p_user_id: userId }),
  setPassword: (userId: number, password: string) =>
    rpc<string>('set_password', { p_user_id: userId, p_password: password }),
  login: (userId: number, password: string) => rpc<string>('login', { p_user_id: userId, p_password: password }),
  whoami: (token: string) => rpc<Me>('whoami', { p_token: token }),

  getMyBids: (token: string) => rpc<Bid[]>('get_my_bids', { p_token: token }),
  saveBids: (token: string, bids: Bid[]) => rpc<void>('save_bids', { p_token: token, p_bids: bids }),

  lockBidding: (token: string) => rpc<void>('lock_bidding', { p_token: token }),
  startColor: (token: string, colorId: number) => rpc<void>('start_color', { p_token: token, p_color_id: colorId }),
  nextTurn: (token: string) => rpc<void>('next_turn', { p_token: token }),
  resetGame: (token: string) => rpc<void>('reset_game', { p_token: token }),
  rollD20: (token: string) => rpc<number>('roll_d20', { p_token: token }),
  adminRollAll: (token: string) => rpc<void>('admin_roll_all', { p_token: token }),
}
