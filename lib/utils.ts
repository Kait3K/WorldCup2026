import { type ClassValue, clsx } from "./vendor/clsx"

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export function normalizeRoomCode(code: string) {
  return code.trim().toUpperCase()
}

export function localPlayerKey(roomCode: string) {
  return `wc2026-player-${normalizeRoomCode(roomCode)}`
}

export function makeRoomUrl(code: string) {
  if (typeof window === "undefined") {
    return `/room/${code}/join`
  }

  return `${window.location.origin}/room/${code}/join`
}

export function playerNameById(players: { id: string; name: string }[], playerId: string) {
  return players.find((player) => player.id === playerId)?.name ?? "Unknown player"
}
