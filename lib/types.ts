export type RoomPhase = "lobby" | "picking" | "revealing" | "results" | "finished"

export type Room = {
  id: string
  code: string
  phase: RoomPhase
  current_round: number
  max_rounds: number
  created_at: string
  updated_at: string
}

export type Player = {
  id: string
  room_id: string
  name: string
  created_at: string
}

export type Pick = {
  id: string
  room_id: string
  player_id: string
  round: number
  country_name: string
  country_code: string
  country_group: string
  created_at: string
}

export type RoundResult = {
  id: string
  room_id: string
  round: number
  country_name: string
  country_code: string
  country_group: string
  winner_player_id: string
  participant_player_ids: string[]
  created_at: string
}

export type PickStatus = {
  player_id: string
  round: number
}
