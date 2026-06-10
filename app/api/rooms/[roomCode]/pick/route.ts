import { NextResponse } from "next/server"
import { getCountryByCode } from "@/lib/countries"
import { normalizeRoomCode } from "@/lib/utils"
import { createServerSupabaseClient } from "@/lib/supabase-server"

type RouteContext = {
  params: Promise<{ roomCode: string }>
}

export async function POST(request: Request, { params }: RouteContext) {
  const { roomCode } = await params
  const body = await request.json().catch(() => null)
  const playerId = String(body?.playerId ?? "")
  const countryCode = String(body?.countryCode ?? "")
  const country = getCountryByCode(countryCode)

  if (!playerId || !country) {
    return NextResponse.json({ error: "プレイヤーまたは国が正しくありません。" }, { status: 400 })
  }

  const supabase = createServerSupabaseClient()
  const code = normalizeRoomCode(roomCode)

  const { data: room, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).single()

  if (roomError || !room) {
    return NextResponse.json({ error: "部屋が見つかりません。" }, { status: 404 })
  }

  if (room.phase === "finished" || room.current_round > room.max_rounds) {
    return NextResponse.json({ error: "ドラフトは終了済みです。" }, { status: 409 })
  }

  if (room.phase !== "picking") {
    return NextResponse.json({ error: "現在は国を選択できません。" }, { status: 409 })
  }

  const { data: player, error: playerError } = await supabase
    .from("players")
    .select("id")
    .eq("id", playerId)
    .eq("room_id", room.id)
    .single()

  if (playerError || !player) {
    return NextResponse.json({ error: "この部屋の参加者ではありません。" }, { status: 403 })
  }

  const { data: claimedCountry, error: claimedError } = await supabase
    .from("results")
    .select("id")
    .eq("room_id", room.id)
    .eq("country_code", country.code)
    .maybeSingle()

  if (claimedError) {
    return NextResponse.json({ error: claimedError.message }, { status: 500 })
  }

  if (claimedCountry) {
    return NextResponse.json({ error: "この国はすでに獲得済みです。" }, { status: 409 })
  }

  const { data: existingPick, error: existingPickError } = await supabase
    .from("picks")
    .select("*")
    .eq("room_id", room.id)
    .eq("player_id", playerId)
    .eq("round", room.current_round)
    .maybeSingle()

  if (existingPickError) {
    return NextResponse.json({ error: existingPickError.message }, { status: 500 })
  }

  if (existingPick) {
    return NextResponse.json({ error: "このラウンドではすでに選択済みです。" }, { status: 409 })
  }

  const { data: pick, error } = await supabase
    .from("picks")
    .insert({
      room_id: room.id,
      player_id: playerId,
      round: room.current_round,
      country_name: country.name,
      country_code: country.code,
      country_group: country.group
    })
    .select()
    .single()

  if (error || !pick) {
    const message = error?.code === "23505" ? "このラウンドではすでに選択済みです。" : (error?.message ?? "選択を保存できませんでした。")
    return NextResponse.json({ error: message }, { status: 409 })
  }

  return NextResponse.json({ pick })
}
