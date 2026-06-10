"use client"

import Link from "next/link"
import { FormEvent, useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { localPlayerKey, normalizeRoomCode } from "@/lib/utils"
import { supabase } from "@/lib/supabase-client"
import type { Player, Room } from "@/lib/types"

export default function JoinRoomPage() {
  const params = useParams<{ code: string }>()
  const router = useRouter()
  const code = useMemo(() => normalizeRoomCode(params.code), [params.code])
  const [room, setRoom] = useState<Room | null>(null)
  const [name, setName] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isJoining, setIsJoining] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let ignore = false

    async function loadRoom() {
      setIsLoading(true)
      setError("")

      const { data, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).maybeSingle<Room>()

      if (ignore) return

      if (roomError || !data) {
        setError("部屋が見つかりません。コードを確認してください。")
        setRoom(null)
        setIsLoading(false)
        return
      }

      setRoom(data)

      const storedPlayerId = window.localStorage.getItem(localPlayerKey(code))
      if (storedPlayerId) {
        const { data: player } = await supabase
          .from("players")
          .select("*")
          .eq("room_id", data.id)
          .eq("id", storedPlayerId)
          .maybeSingle<Player>()

        if (player && !ignore) {
          router.replace(`/room/${code}`)
          return
        }
      }

      setIsLoading(false)
    }

    loadRoom()

    return () => {
      ignore = true
    }
  }, [code, router])

  async function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")

    if (!name.trim()) {
      setError("名前を入力してください。")
      return
    }

    setIsJoining(true)

    const response = await fetch(`/api/rooms/${code}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    })
    const payload = await response.json()
    setIsJoining(false)

    if (!response.ok) {
      setError(payload.error ?? "参加できませんでした。")
      return
    }

    window.localStorage.setItem(localPlayerKey(code), payload.player.id)
    router.push(`/room/${code}`)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-8">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft sm:p-8">
        <Link href="/" className="text-sm font-bold text-emerald-700">
          トップへ
        </Link>
        <h1 className="mt-4 text-3xl font-black text-slate-950">部屋に参加</h1>
        <div className="mt-4 rounded-md bg-slate-100 px-4 py-3 text-center text-3xl font-black tracking-widest text-slate-950">
          {code}
        </div>

        {isLoading ? <p className="mt-6 text-sm font-semibold text-slate-500">部屋を確認しています...</p> : null}

        {!isLoading && room ? (
          <form onSubmit={join} className="mt-6 space-y-4">
            <label className="block">
              <span className="text-sm font-bold text-slate-700">名前</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="例：Kaito"
                className="mt-2 w-full rounded-md border border-slate-300 px-4 py-4 text-lg font-bold outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <button
              type="submit"
              disabled={isJoining || room.phase === "finished"}
              className="w-full rounded-md bg-emerald-700 px-5 py-4 text-lg font-black text-white disabled:bg-emerald-300"
            >
              {isJoining ? "参加中..." : "参加する"}
            </button>
          </form>
        ) : null}

        {error ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}
      </section>
    </main>
  )
}
