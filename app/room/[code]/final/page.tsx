"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams } from "next/navigation"
import { FlagIcon } from "@/components/FlagIcon"
import { normalizeRoomCode, playerNameById } from "@/lib/utils"
import { supabase } from "@/lib/supabase-client"
import type { Player, Room, RoundResult } from "@/lib/types"

export default function FinalPage() {
  const params = useParams<{ code: string }>()
  const code = useMemo(() => normalizeRoomCode(params.code), [params.code])

  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [results, setResults] = useState<RoundResult[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  const loadData = useCallback(async () => {
    setError("")

    const { data: fetchedRoom, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).maybeSingle<Room>()

    if (roomError || !fetchedRoom) {
      setRoom(null)
      setError("部屋が見つかりません。")
      setIsLoading(false)
      return
    }

    const [playersResponse, resultsResponse] = await Promise.all([
      supabase.from("players").select("*").eq("room_id", fetchedRoom.id).order("created_at"),
      supabase.from("results").select("*").eq("room_id", fetchedRoom.id).order("round").order("country_name")
    ])

    if (playersResponse.error || resultsResponse.error) {
      setError(playersResponse.error?.message ?? resultsResponse.error?.message ?? "読み込みに失敗しました。")
    }

    setRoom(fetchedRoom)
    setPlayers((playersResponse.data ?? []) as Player[])
    setResults((resultsResponse.data ?? []) as RoundResult[])
    setIsLoading(false)
  }, [code])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`room-final-${room.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${room.id}` }, loadData)
      .on("postgres_changes", { event: "*", schema: "public", table: "results", filter: `room_id=eq.${room.id}` }, loadData)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadData, room?.id])

  const resultsByRound = useMemo(() => {
    return results.reduce<Record<number, RoundResult[]>>((groups, result) => {
      groups[result.round] ??= []
      groups[result.round].push(result)
      return groups
    }, {})
  }, [results])

  if (isLoading) {
    return (
      <main className="mx-auto min-h-dvh max-w-5xl px-4 py-6">
        <div className="rounded-lg border border-slate-200 bg-white p-5 text-sm font-semibold text-slate-500 shadow-soft">
          読み込み中...
        </div>
      </main>
    )
  }

  if (!room) {
    return (
      <main className="mx-auto min-h-dvh max-w-xl px-4 py-8">
        <div className="rounded-lg border border-red-200 bg-white p-5 shadow-soft">
          <p className="font-bold text-red-700">{error || "部屋が見つかりません。"}</p>
          <Link href="/" className="mt-4 inline-flex rounded-md bg-slate-950 px-4 py-3 text-sm font-bold text-white">
            トップへ戻る
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-5 safe-bottom">
      <header className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
        <p className="text-xs font-black uppercase tracking-wide text-emerald-700">Room {room.code}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-black text-slate-950">最終結果</h1>
            <p className="mt-1 text-sm font-semibold text-slate-500">各プレイヤーが獲得した国一覧です。</p>
          </div>
          <Link href={`/room/${code}`} className="rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700">
            ルームへ
          </Link>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      ) : null}

      <section className="mt-4 grid gap-4 md:grid-cols-2">
        {players.map((player) => {
          const claimed = results.filter((result) => result.winner_player_id === player.id)

          return (
            <article key={player.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="break-words text-xl font-black text-slate-950">{player.name}</h2>
              <p className="mt-1 text-sm font-bold text-slate-500">{claimed.length}カ国獲得</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {claimed.length ? (
                  claimed.map((result) => (
                    <span key={result.id} className="inline-flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-950">
                      <FlagIcon code={result.country_code} className="h-4 w-6 text-base" />
                      {result.country_name} / Group {result.country_group}
                    </span>
                  ))
                ) : (
                  <span className="text-sm font-semibold text-slate-500">獲得国なし</span>
                )}
              </div>
            </article>
          )
        })}
      </section>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
        <h2 className="text-2xl font-black text-slate-950">ラウンド別結果</h2>
        <div className="mt-4 grid gap-4">
          {Array.from({ length: room.max_rounds }, (_, index) => index + 1).map((round) => {
            const roundResults = resultsByRound[round] ?? []

            return (
              <div key={round} className="rounded-lg border border-slate-200 p-4">
                <h3 className="text-lg font-black text-slate-950">Round {round}</h3>
                {roundResults.length ? (
                  <div className="mt-3 grid gap-2">
                    {roundResults.map((result) => (
                      <div key={result.id} className="flex flex-col gap-1 rounded-md bg-slate-50 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <span className="inline-flex items-center gap-2 font-bold text-slate-900">
                          <FlagIcon code={result.country_code} className="h-4 w-6 text-base" />
                          {result.country_name} / Group {result.country_group}
                        </span>
                        <span className="text-sm font-black text-emerald-700">
                          {playerNameById(players, result.winner_player_id)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-semibold text-slate-500">結果なし</p>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </main>
  )
}
