import { NextResponse } from "next/server"
import { normalizeRoomCode } from "@/lib/utils"
import { createServerSupabaseClient } from "@/lib/supabase-server"

type RouteContext = {
  params: Promise<{ roomCode: string }>
}

export async function POST(request: Request, { params }: RouteContext) {
  const { roomCode } = await params
  const { name } = await request.json().catch(() => ({ name: "" }))
  const trimmedName = String(name ?? "").trim()

  if (!trimmedName) {
    return NextResponse.json({ error: "名前を入力してください。" }, { status: 400 })
  }

  const supabase = createServerSupabaseClient()
  const code = normalizeRoomCode(roomCode)

  const { data: room, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).single()

  if (roomError || !room) {
    return NextResponse.json({ error: "部屋が見つかりません。" }, { status: 404 })
  }

  if (room.phase === "finished") {
    return NextResponse.json({ error: "この部屋は終了済みです。" }, { status: 409 })
  }

  if (room.phase !== "lobby") {
    return NextResponse.json({ error: "この部屋は開始済みです。新しい参加者は追加できません。" }, { status: 409 })
  }

  const { data: player, error } = await supabase
    .from("players")
    .insert({
      room_id: room.id,
      name: trimmedName
    })
    .select()
    .single()

  if (error || !player) {
    return NextResponse.json({ error: error?.message ?? "参加に失敗しました。" }, { status: 500 })
  }

  return NextResponse.json({ player, room })
}
