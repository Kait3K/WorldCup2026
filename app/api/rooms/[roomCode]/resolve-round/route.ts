import { randomInt } from "crypto"
import { NextResponse } from "next/server"
import { normalizeRoomCode } from "@/lib/utils"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import type { Pick, Player, RoundResult, Room } from "@/lib/types"

export const runtime = "nodejs"

type RouteContext = {
  params: Promise<{ roomCode: string }>
}

function groupPicksByCountry(picks: Pick[]) {
  return picks.reduce<Record<string, Pick[]>>((groups, pick) => {
    groups[pick.country_code] ??= []
    groups[pick.country_code].push(pick)
    return groups
  }, {})
}

async function fetchRoundResults(supabase: ReturnType<typeof createServerSupabaseClient>, roomId: string, round: number) {
  const { data, error } = await supabase
    .from("results")
    .select("*")
    .eq("room_id", roomId)
    .eq("round", round)
    .order("country_name")

  if (error) {
    throw new Error(error.message)
  }

  return data as RoundResult[]
}

export async function POST(_request: Request, { params }: RouteContext) {
  const { roomCode } = await params
  const supabase = createServerSupabaseClient()
  const code = normalizeRoomCode(roomCode)

  const { data: room, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).single<Room>()

  if (roomError || !room) {
    return NextResponse.json({ error: "部屋が見つかりません。" }, { status: 404 })
  }

  if (room.phase === "finished") {
    return NextResponse.json({ error: "ドラフトは終了済みです。" }, { status: 409 })
  }

  const existingResults = await fetchRoundResults(supabase, room.id, room.current_round)

  if (existingResults.length > 0) {
    if (room.phase !== "results") {
      await supabase.from("rooms").update({ phase: "results" }).eq("id", room.id)
    }

    return NextResponse.json({ results: existingResults, alreadyResolved: true })
  }

  if (room.phase !== "picking" && room.phase !== "revealing") {
    return NextResponse.json({ error: "このラウンドは抽選できません。" }, { status: 409 })
  }

  const [{ data: players, error: playersError }, { data: picks, error: picksError }] = await Promise.all([
    supabase.from("players").select("*").eq("room_id", room.id).order("created_at"),
    supabase.from("picks").select("*").eq("room_id", room.id).eq("round", room.current_round)
  ])

  if (playersError || picksError) {
    return NextResponse.json({ error: playersError?.message ?? picksError?.message ?? "データ取得に失敗しました。" }, { status: 500 })
  }

  const roomPlayers = (players ?? []) as Player[]
  const roundPicks = (picks ?? []) as Pick[]
  const pickedPlayerIds = new Set(roundPicks.map((pick) => pick.player_id))
  const allPlayersPicked = roomPlayers.length > 0 && roomPlayers.every((player) => pickedPlayerIds.has(player.id))

  if (!allPlayersPicked) {
    return NextResponse.json({ error: "全員の選択が完了していません。" }, { status: 409 })
  }

  await supabase.from("rooms").update({ phase: "revealing" }).eq("id", room.id).eq("phase", "picking")

  const groupedPicks = groupPicksByCountry(roundPicks)
  const resultRows = Object.values(groupedPicks).map((countryPicks) => {
    const winnerPick = countryPicks.length === 1 ? countryPicks[0] : countryPicks[randomInt(countryPicks.length)]

    return {
      room_id: room.id,
      round: room.current_round,
      country_name: winnerPick.country_name,
      country_code: winnerPick.country_code,
      country_group: winnerPick.country_group,
      winner_player_id: winnerPick.player_id,
      participant_player_ids: countryPicks.map((pick) => pick.player_id)
    }
  })

  const { data: insertedResults, error: insertError } = await supabase.from("results").insert(resultRows).select()

  if (insertError) {
    if (insertError.code === "23505") {
      const results = await fetchRoundResults(supabase, room.id, room.current_round)
      await supabase.from("rooms").update({ phase: "results" }).eq("id", room.id)
      return NextResponse.json({ results, alreadyResolved: true })
    }

    await supabase.from("rooms").update({ phase: "picking" }).eq("id", room.id).eq("phase", "revealing")
    return NextResponse.json({ error: insertError.message }, { status: 500 })
  }

  await supabase.from("rooms").update({ phase: "results" }).eq("id", room.id)

  return NextResponse.json({ results: insertedResults ?? [], alreadyResolved: false })
}
