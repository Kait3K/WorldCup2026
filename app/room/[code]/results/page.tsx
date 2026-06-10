"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { RouletteResultCard } from "@/components/RouletteResultCard"
import { normalizeRoomCode } from "@/lib/utils"
import { supabase } from "@/lib/supabase-client"
import type { PickStatus, Player, Room, RoundResult } from "@/lib/types"

const ROULETTE_DURATION_MS = 3200

export default function ResultsPage() {
  const params = useParams<{ code: string }>()
  const router = useRouter()
  const code = useMemo(() => normalizeRoomCode(params.code), [params.code])

  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [pickStatuses, setPickStatuses] = useState<PickStatus[]>([])
  const [results, setResults] = useState<RoundResult[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isResolving, setIsResolving] = useState(false)
  const [isAdvancing, setIsAdvancing] = useState(false)
  const [showFinalResult, setShowFinalResult] = useState(false)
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

    const [playersResponse, picksResponse, resultsResponse] = await Promise.all([
      supabase.from("players").select("*").eq("room_id", fetchedRoom.id).order("created_at"),
      supabase.from("picks").select("player_id, round").eq("room_id", fetchedRoom.id).eq("round", fetchedRoom.current_round),
      supabase
        .from("results")
        .select("*")
        .eq("room_id", fetchedRoom.id)
        .eq("round", fetchedRoom.current_round)
        .order("country_name")
    ])

    if (playersResponse.error || picksResponse.error || resultsResponse.error) {
      setError(playersResponse.error?.message ?? picksResponse.error?.message ?? resultsResponse.error?.message ?? "読み込みに失敗しました。")
    }

    setRoom(fetchedRoom)
    setPlayers((playersResponse.data ?? []) as Player[])
    setPickStatuses((picksResponse.data ?? []) as PickStatus[])
    setResults((resultsResponse.data ?? []) as RoundResult[])
    setIsLoading(false)
  }, [code])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`room-results-${room.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${room.id}` }, loadData)
      .on("postgres_changes", { event: "*", schema: "public", table: "picks", filter: `room_id=eq.${room.id}` }, loadData)
      .on("postgres_changes", { event: "*", schema: "public", table: "results", filter: `room_id=eq.${room.id}` }, loadData)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [loadData, room?.id])

  useEffect(() => {
    if (room?.phase === "finished") {
      router.replace(`/room/${code}/final`)
    }
  }, [code, room?.phase, router])

  const pickedPlayerIds = useMemo(() => new Set(pickStatuses.map((pick) => pick.player_id)), [pickStatuses])
  const allPlayersPicked = players.length > 0 && players.every((player) => pickedPlayerIds.has(player.id))
  const hasRoulette = results.some((result) => result.participant_player_ids.length > 1)
  const resultsKey = results.map((result) => `${result.id}:${result.winner_player_id}`).join("|")

  useEffect(() => {
    if (!results.length) {
      setShowFinalResult(false)
      return
    }

    if (!hasRoulette) {
      setShowFinalResult(true)
      return
    }

    setShowFinalResult(false)
    const timeoutId = window.setTimeout(() => {
      setShowFinalResult(true)
    }, ROULETTE_DURATION_MS)

    return () => window.clearTimeout(timeoutId)
  }, [hasRoulette, results.length, resultsKey])

  async function resolveRound() {
    setIsResolving(true)
    setError("")

    const response = await fetch(`/api/rooms/${code}/resolve-round`, { method: "POST" })
    const payload = await response.json()
    setIsResolving(false)

    if (!response.ok) {
      setError(payload.error ?? "抽選に失敗しました。")
      return
    }

    await loadData()
  }

  async function advanceRound() {
    setIsAdvancing(true)
    setError("")

    const response = await fetch(`/api/rooms/${code}/advance`, { method: "POST" })
    const payload = await response.json()
    setIsAdvancing(false)

    if (!response.ok) {
      setError(payload.error ?? "次のラウンドへ進めませんでした。")
      return
    }

    if (payload.room.phase === "finished") {
      router.push(`/room/${code}/final`)
      return
    }

    router.push(`/room/${code}`)
  }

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
    <main className="mx-auto min-h-dvh w-full max-w-5xl px-4 py-5 safe-bottom">
      <header className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
        <p className="text-xs font-black uppercase tracking-wide text-emerald-700">Room {room.code}</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-black text-slate-950">Round {room.current_round} Results</h1>
            <p className="mt-1 text-sm font-semibold text-slate-500">国ごとに勝者を保存しています。</p>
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

      {!results.length ? (
        <section className="mt-4 rounded-lg border border-slate-200 bg-white p-5 shadow-soft">
          <h2 className="text-xl font-black text-slate-950">まだ結果がありません</h2>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            {allPlayersPicked ? "全員の選択が完了しています。抽選できます。" : "全員の選択が完了すると公開できます。"}
          </p>
          <button
            type="button"
            onClick={resolveRound}
            disabled={!allPlayersPicked || isResolving}
            className="mt-5 w-full rounded-md bg-slate-950 px-5 py-4 text-lg font-black text-white disabled:bg-slate-400"
          >
            {isResolving ? "抽選中..." : "公開して抽選する"}
          </button>
        </section>
      ) : (
        <section className="mt-4 grid gap-4">
          {hasRoulette && !showFinalResult ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-black text-emerald-900">
              被った国ごとにルーレットを表示中です。
            </div>
          ) : null}

          {results.map((result) => (
            <RouletteResultCard
              key={result.id}
              result={result}
              players={players}
              showFinalResult={showFinalResult}
            />
          ))}

          <button
            type="button"
            onClick={advanceRound}
            disabled={isAdvancing || !showFinalResult}
            className="rounded-md bg-emerald-700 px-5 py-4 text-lg font-black text-white disabled:bg-emerald-300"
          >
            {isAdvancing
              ? "進行中..."
              : !showFinalResult
                ? "ルーレット中..."
                : room.current_round >= room.max_rounds
                  ? "最終結果へ進む"
                  : "次のラウンドへ進む"}
          </button>
        </section>
      )}
    </main>
  )
}
