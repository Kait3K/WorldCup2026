"use client"

import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ConfirmPickModal } from "@/components/ConfirmPickModal"
import { CountryPicker } from "@/components/CountryPicker"
import { FlagIcon } from "@/components/FlagIcon"
import { type Country } from "@/lib/countries"
import { localPlayerKey, makeRoomUrl, normalizeRoomCode } from "@/lib/utils"
import { supabase } from "@/lib/supabase-client"
import type { Pick, PickStatus, Player, Room, RoundResult } from "@/lib/types"

const phaseLabels: Record<Room["phase"], string> = {
  lobby: "待機中",
  picking: "選択中",
  revealing: "公開中",
  results: "結果表示",
  finished: "終了"
}

export default function RoomPage() {
  const params = useParams<{ code: string }>()
  const router = useRouter()
  const code = useMemo(() => normalizeRoomCode(params.code), [params.code])

  const [room, setRoom] = useState<Room | null>(null)
  const [players, setPlayers] = useState<Player[]>([])
  const [pickStatuses, setPickStatuses] = useState<PickStatus[]>([])
  const [myPick, setMyPick] = useState<Pick | null>(null)
  const [results, setResults] = useState<RoundResult[]>([])
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isStarting, setIsStarting] = useState(false)
  const [isSubmittingPick, setIsSubmittingPick] = useState(false)
  const [isResolving, setIsResolving] = useState(false)
  const [error, setError] = useState("")
  const [pickError, setPickError] = useState("")

  const loadRoomData = useCallback(async () => {
    setError("")

    const { data: fetchedRoom, error: roomError } = await supabase.from("rooms").select("*").eq("code", code).maybeSingle<Room>()

    if (roomError || !fetchedRoom) {
      setRoom(null)
      setIsLoading(false)
      setError("部屋が見つかりません。")
      return
    }

    const storedPlayerId = window.localStorage.getItem(localPlayerKey(code))
    setRoom(fetchedRoom)
    setPlayerId(storedPlayerId)

    const [playersResponse, pickStatusResponse, resultsResponse, currentPlayerResponse, myPickResponse] = await Promise.all([
      supabase.from("players").select("*").eq("room_id", fetchedRoom.id).order("created_at"),
      supabase
        .from("picks")
        .select("player_id, round")
        .eq("room_id", fetchedRoom.id)
        .eq("round", fetchedRoom.current_round),
      supabase.from("results").select("*").eq("room_id", fetchedRoom.id).order("round").order("country_name"),
      storedPlayerId
        ? supabase.from("players").select("*").eq("room_id", fetchedRoom.id).eq("id", storedPlayerId).maybeSingle<Player>()
        : Promise.resolve({ data: null, error: null }),
      storedPlayerId
        ? supabase
            .from("picks")
            .select("*")
            .eq("room_id", fetchedRoom.id)
            .eq("round", fetchedRoom.current_round)
            .eq("player_id", storedPlayerId)
            .maybeSingle<Pick>()
        : Promise.resolve({ data: null, error: null })
    ])

    if (playersResponse.error || pickStatusResponse.error || resultsResponse.error) {
      setError(playersResponse.error?.message ?? pickStatusResponse.error?.message ?? resultsResponse.error?.message ?? "読み込みに失敗しました。")
    }

    setPlayers((playersResponse.data ?? []) as Player[])
    setPickStatuses((pickStatusResponse.data ?? []) as PickStatus[])
    setResults((resultsResponse.data ?? []) as RoundResult[])
    setCurrentPlayer((currentPlayerResponse.data ?? null) as Player | null)
    setMyPick((myPickResponse.data ?? null) as Pick | null)
    setIsLoading(false)
  }, [code])

  useEffect(() => {
    loadRoomData()
  }, [loadRoomData])

  useEffect(() => {
    if (!room?.id) return

    const channel = supabase
      .channel(`room-${room.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${room.id}` }, loadRoomData)
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `room_id=eq.${room.id}` }, loadRoomData)
      .on("postgres_changes", { event: "*", schema: "public", table: "picks", filter: `room_id=eq.${room.id}` }, loadRoomData)
      .on("postgres_changes", { event: "*", schema: "public", table: "results", filter: `room_id=eq.${room.id}` }, loadRoomData)
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [room?.id, loadRoomData])

  const pickedPlayerIds = useMemo(() => new Set(pickStatuses.map((pick) => pick.player_id)), [pickStatuses])
  const allPlayersPicked = players.length > 0 && players.every((player) => pickedPlayerIds.has(player.id))
  const claimedCountryCodes = useMemo(() => new Set(results.map((result) => result.country_code)), [results])
  const myClaimedResults = useMemo(
    () => results.filter((result) => result.winner_player_id === playerId),
    [playerId, results]
  )

  const resolveRound = useCallback(async () => {
    if (isResolving) return

    setIsResolving(true)
    setError("")

    const response = await fetch(`/api/rooms/${code}/resolve-round`, { method: "POST" })
    const payload = await response.json()
    setIsResolving(false)

    if (!response.ok) {
      setError(payload.error ?? "抽選に失敗しました。")
      return
    }

    router.push(`/room/${code}/results`)
  }, [code, isResolving, router])

  useEffect(() => {
    if (!room) return

    if (room.phase === "finished") {
      router.replace(`/room/${code}/final`)
      return
    }

    if (room.phase === "results") {
      router.replace(`/room/${code}/results`)
      return
    }

    if (room.phase === "picking" && allPlayersPicked) {
      resolveRound()
    }
  }, [allPlayersPicked, code, resolveRound, room, router])

  async function startDraft() {
    setIsStarting(true)
    setError("")

    const response = await fetch(`/api/rooms/${code}/start`, { method: "POST" })
    const payload = await response.json()
    setIsStarting(false)

    if (!response.ok) {
      setError(payload.error ?? "開始できませんでした。")
      return
    }

    await loadRoomData()
  }

  async function confirmPick() {
    if (!selectedCountry || !playerId) return

    setIsSubmittingPick(true)
    setPickError("")

    const response = await fetch(`/api/rooms/${code}/pick`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        playerId,
        countryCode: selectedCountry.code
      })
    })
    const payload = await response.json()
    setIsSubmittingPick(false)

    if (!response.ok) {
      setPickError(payload.error ?? "選択を保存できませんでした。")
      return
    }

    setSelectedCountry(null)
    await loadRoomData()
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
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-4 py-5 safe-bottom">
      <header className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-emerald-700">Room {room.code}</p>
          <h1 className="mt-1 text-2xl font-black text-slate-950">Round {room.current_round} / {room.max_rounds}</h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">{phaseLabels[room.phase]}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/room/${code}/results`} className="rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700">
            結果
          </Link>
          <Link href={`/room/${code}/final`} className="rounded-md border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700">
            最終結果
          </Link>
        </div>
      </header>

      {error ? (
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {error}
        </p>
      ) : null}

      {!currentPlayer ? (
        <section className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="font-bold text-amber-900">このブラウザではまだ参加していません。</p>
          <Link href={`/room/${code}/join`} className="mt-3 inline-flex rounded-md bg-amber-600 px-4 py-3 text-sm font-black text-white">
            名前を入力して参加
          </Link>
        </section>
      ) : null}

      <div className="mt-4 grid gap-4 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">参加者</h2>
            <div className="mt-3 space-y-2">
              {players.length ? (
                players.map((player) => (
                  <div key={player.id} className="flex items-center justify-between gap-3 rounded-md bg-slate-50 px-3 py-2">
                    <span className="min-w-0 break-words text-sm font-bold text-slate-800">
                      {player.name}
                      {player.id === playerId ? <span className="ml-1 text-emerald-700">自分</span> : null}
                    </span>
                    {room.phase === "picking" ? (
                      <span className={pickedPlayerIds.has(player.id) ? "text-sm font-black text-emerald-700" : "text-sm font-bold text-slate-400"}>
                        {pickedPlayerIds.has(player.id) ? "完了" : "未選択"}
                      </span>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-sm font-semibold text-slate-500">参加者はいません。</p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">自分の獲得国</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {myClaimedResults.length ? (
                myClaimedResults.map((result) => (
                  <span key={result.id} className="rounded-md bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900">
                    <FlagIcon code={result.country_code} className="mr-1 h-4 w-6 text-base align-[-2px]" /> {result.country_name}
                  </span>
                ))
              ) : (
                <p className="text-sm font-semibold text-slate-500">まだ獲得国はありません。</p>
              )}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-lg font-black text-slate-950">全体の獲得済み国</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {results.length ? (
                results.map((result) => (
                  <span key={result.id} className="rounded-md bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
                    <FlagIcon code={result.country_code} className="mr-1 h-4 w-6 text-base align-[-2px]" /> {result.country_name}
                  </span>
                ))
              ) : (
                <p className="text-sm font-semibold text-slate-500">まだありません。</p>
              )}
            </div>
          </section>
        </aside>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-soft">
          {room.phase === "lobby" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-black text-slate-950">待機中</h2>
                <p className="mt-2 break-all text-sm font-semibold text-slate-500">{makeRoomUrl(code)}</p>
              </div>
              <button
                type="button"
                onClick={startDraft}
                disabled={isStarting || players.length === 0}
                className="w-full rounded-md bg-emerald-700 px-5 py-4 text-lg font-black text-white disabled:bg-emerald-300"
              >
                {isStarting ? "開始中..." : "ドラフト開始"}
              </button>
            </div>
          ) : null}

          {room.phase === "picking" ? (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-black text-slate-950">国を1つ選択</h2>
                <p className="mt-2 text-sm font-semibold text-slate-500">
                  獲得済みの国だけ選択不可です。現在ラウンドで他の人が選んだ国は公開まで見えません。
                </p>
              </div>

              {myPick ? (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                  <p className="text-sm font-black text-emerald-800">選択完了。全員の選択を待っています。</p>
                  <p className="mt-2 text-xl font-black text-slate-950">
                    <FlagIcon code={myPick.country_code} className="mr-2 h-6 w-9 text-2xl align-[-4px]" /> {myPick.country_name}
                  </p>
                </div>
              ) : currentPlayer ? (
                <CountryPicker claimedCountryCodes={claimedCountryCodes} onChoose={(country) => {
                  setPickError("")
                  setSelectedCountry(country)
                }} />
              ) : (
                <p className="rounded-md bg-slate-100 px-3 py-3 text-sm font-semibold text-slate-600">
                  参加すると国を選択できます。
                </p>
              )}

              {allPlayersPicked ? (
                <button
                  type="button"
                  onClick={resolveRound}
                  disabled={isResolving}
                  className="w-full rounded-md bg-slate-950 px-5 py-4 text-lg font-black text-white disabled:bg-slate-400"
                >
                  {isResolving ? "抽選中..." : "公開して抽選する"}
                </button>
              ) : null}
            </div>
          ) : null}

          {room.phase === "revealing" ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-center">
              <p className="text-lg font-black text-emerald-900">公開・抽選中です...</p>
            </div>
          ) : null}
        </section>
      </div>

      {selectedCountry ? (
        <ConfirmPickModal
          country={selectedCountry}
          isSubmitting={isSubmittingPick}
          error={pickError}
          onCancel={() => {
            if (!isSubmittingPick) setSelectedCountry(null)
          }}
          onConfirm={confirmPick}
        />
      ) : null}
    </main>
  )
}
