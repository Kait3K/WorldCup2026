import { NextResponse } from "next/server"
import { normalizeRoomCode } from "@/lib/utils"
import { createServerSupabaseClient } from "@/lib/supabase-server"

type RouteContext = {
  params: Promise<{ roomCode: string }>
}

export async function POST(_request: Request, { params }: RouteContext) {
  const { roomCode } = await params
  const supabase = createServerSupabaseClient()
  const code = normalizeRoomCode(roomCode)

  const { data: room, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).single()

  if (roomError || !room) {
    return NextResponse.json({ error: "部屋が見つかりません。" }, { status: 404 })
  }

  if (room.phase !== "lobby") {
    return NextResponse.json({ room })
  }

  const { count, error: countError } = await supabase
    .from("players")
    .select("id", { count: "exact", head: true })
    .eq("room_id", room.id)

  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 })
  }

  if (!count) {
    return NextResponse.json({ error: "参加者が1人以上必要です。" }, { status: 400 })
  }

  const { data: updatedRoom, error } = await supabase
    .from("rooms")
    .update({
      phase: "picking",
      current_round: 1
    })
    .eq("id", room.id)
    .eq("phase", "lobby")
    .select()
    .single()

  if (error || !updatedRoom) {
    return NextResponse.json({ error: error?.message ?? "開始できませんでした。" }, { status: 500 })
  }

  return NextResponse.json({ room: updatedRoom })
}
