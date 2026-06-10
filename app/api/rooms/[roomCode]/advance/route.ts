import { NextResponse } from "next/server"
import { normalizeRoomCode } from "@/lib/utils"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import type { Room } from "@/lib/types"

type RouteContext = {
  params: Promise<{ roomCode: string }>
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
    return NextResponse.json({ room })
  }

  if (room.phase !== "results") {
    return NextResponse.json({ error: "結果確定後に進行できます。" }, { status: 409 })
  }

  const { count, error: resultsError } = await supabase
    .from("results")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id)
    .eq("round", room.current_round)

  if (resultsError) {
    return NextResponse.json({ error: resultsError.message }, { status: 500 })
  }

  if (!count) {
    return NextResponse.json({ error: "このラウンドの結果がまだありません。" }, { status: 409 })
  }

  const nextPhase = room.current_round >= room.max_rounds ? "finished" : "picking"
  const nextRound = room.current_round >= room.max_rounds ? room.current_round : room.current_round + 1

  const { data: updatedRooms, error } = await supabase
    .from("rooms")
    .update({
      phase: nextPhase,
      current_round: nextRound
    })
    .eq("id", room.id)
    .eq("phase", "results")
    .eq("current_round", room.current_round)
    .select()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  if (!updatedRooms?.length) {
    const { data: latestRoom } = await supabase.from("rooms").select("*").eq("id", room.id).single<Room>()
    return NextResponse.json({ room: latestRoom ?? room })
  }

  return NextResponse.json({ room: updatedRooms[0] })
}
