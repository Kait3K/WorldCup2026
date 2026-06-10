import { NextResponse } from "next/server"
import { createServerSupabaseClient } from "@/lib/supabase-server"

function generateRoomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  return Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")
}

export async function POST() {
  const supabase = createServerSupabaseClient()

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = generateRoomCode()
    const { data, error } = await supabase
      .from("rooms")
      .insert({
        code,
        phase: "lobby",
        current_round: 1,
        max_rounds: 4
      })
      .select()
      .single()

    if (!error && data) {
      return NextResponse.json({ room: data })
    }

    if (error?.code !== "23505") {
      return NextResponse.json({ error: error?.message ?? "Failed to create room" }, { status: 500 })
    }
  }

  return NextResponse.json({ error: "Could not generate a unique room code" }, { status: 500 })
}
