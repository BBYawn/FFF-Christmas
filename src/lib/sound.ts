import { useSyncExternalStore } from 'react'
import yourTurnSrc from '../assets/your turn to pick.mp3'

// Mobile browsers only allow an audio element to play programmatically after it has been
// played once inside a user gesture, so one shared element is "unlocked" on the first tap.
const yourTurn = new Audio(yourTurnSrc)
yourTurn.preload = 'auto'

const MUTED_KEY = 'fff-christmas-muted'
const UNLOCK_EVENTS = ['click', 'touchend', 'keydown'] as const
const listeners = new Set<() => void>()
let unlocked = false
let muted = localStorage.getItem(MUTED_KEY) === '1'

const notify = () => listeners.forEach((l) => l())

export function unlockAudio() {
  if (unlocked) return
  yourTurn.muted = true
  yourTurn
    .play()
    .then(() => {
      yourTurn.pause()
      yourTurn.currentTime = 0
      yourTurn.muted = false
      unlocked = true
      UNLOCK_EVENTS.forEach((e) => window.removeEventListener(e, unlockAudio))
      notify()
    })
    .catch(() => {
      yourTurn.muted = false
    })
}

export function installAudioUnlock() {
  UNLOCK_EVENTS.forEach((e) => window.addEventListener(e, unlockAudio, { passive: true }))
}

export function toggleMuted() {
  muted = !muted
  localStorage.setItem(MUTED_KEY, muted ? '1' : '0')
  notify()
}

export function playYourTurn() {
  if (muted) return
  yourTurn.muted = false
  yourTurn.currentTime = 0
  yourTurn.play().catch(() => {})
}

const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

export function useAudioUnlocked(): boolean {
  return useSyncExternalStore(subscribe, () => unlocked)
}

export function useSoundMuted(): boolean {
  return useSyncExternalStore(subscribe, () => muted)
}
