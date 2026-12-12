import type { PickRow } from './types'

export function sameKey(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((v, i) => v === b[i])
}

export interface TurnInfo {
  /** Row at the current turn index (undefined while data is loading). */
  current: PickRow | undefined
  /** Users still tied with the current row; more than one means a roll-off is needed. */
  group: PickRow[]
  needsRoll: boolean
  /** Everyone who bid the same points as the current row (the original tie). */
  tieGroup: PickRow[]
  isLastTurn: boolean
}

export function getTurnInfo(picks: PickRow[], turnIndex: number): TurnInfo {
  const current = picks[turnIndex]
  const group = current ? picks.filter((p) => sameKey(p.sort_key, current.sort_key)) : []
  const tieGroup = current ? picks.filter((p) => p.points === current.points) : []
  return {
    current,
    group,
    needsRoll: group.length > 1,
    tieGroup,
    isLastTurn: turnIndex >= picks.length - 1,
  }
}
