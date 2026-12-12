export type Phase = 'bidding' | 'waiting' | 'picking' | 'finished'

export interface Color {
  id: number
  name: string
  hex: string
  sort_order: number
  picked: boolean
}

export interface PublicUser {
  id: number
  name: string
  color_id: number | null
  is_admin: boolean
}

export type Me = PublicUser

export interface GameState {
  id: number
  phase: Phase
  current_color_id: number | null
  chooser_user_id: number | null
  turn_index: number
  budget: number
  updated_at: string
}

export interface PickRow {
  color_id: number
  user_id: number
  points: number
  sort_key: number[]
  pending_roll: number | null
  last_roll: number | null
  roll_count: number
  roll_round: number
}

export interface Bid {
  color_id: number
  points: number
}
