"use client"

import { useEffect, useMemo, useState } from "react"
import { FlagIcon } from "@/components/FlagIcon"
import { playerNameById } from "@/lib/utils"
import type { Player, RoundResult } from "@/lib/types"
import { cn } from "@/lib/utils"

type RouletteResultCardProps = {
  result: RoundResult
  players: Player[]
  showFinalResult: boolean
}

export function RouletteResultCard({ result, players, showFinalResult }: RouletteResultCardProps) {
  const participants = result.participant_player_ids
  const isContested = participants.length > 1
  const participantsKey = participants.join(":")
  const [activePlayerId, setActivePlayerId] = useState(participants[0] ?? result.winner_player_id)
  const isRevealed = !isContested || showFinalResult

  useEffect(() => {
    setActivePlayerId(participants[0] ?? result.winner_player_id)
  }, [participantsKey, result.winner_player_id])

  useEffect(() => {
    if (!isContested || showFinalResult) {
      setActivePlayerId(result.winner_player_id)
      return
    }

    let index = 0
    const intervalId = window.setInterval(() => {
      index = (index + 1) % participants.length
      setActivePlayerId(participants[index])
    }, 110)

    return () => window.clearInterval(intervalId)
  }, [isContested, participants, result.winner_player_id, showFinalResult])

  const winnerName = playerNameById(players, result.winner_player_id)
  const activeName = playerNameById(players, activePlayerId)
  const losers = useMemo(
    () => participants.filter((playerId) => playerId !== result.winner_player_id),
    [participants, result.winner_player_id]
  )

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-4">
        <FlagIcon code={result.country_code} className="h-12 w-16 text-5xl" />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-2xl font-black text-slate-950">{result.country_name}</h2>
          <p className="text-sm font-bold text-slate-500">Group {result.country_group}</p>
        </div>
      </div>

      <div className="mt-5 rounded-md bg-slate-50 p-3">
        <p className="text-xs font-black uppercase tracking-wide text-slate-500">選択者</p>
        <p className="mt-2 text-base font-bold text-slate-900">
          {participants.map((playerId) => playerNameById(players, playerId)).join(", ")}
        </p>
      </div>

      {isContested ? (
        <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950 p-4 text-white">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-black uppercase tracking-wide text-emerald-300">Roulette</p>
            <span className="rounded-md bg-white/10 px-2 py-1 text-xs font-black text-white">
              {isRevealed ? "確定" : "抽選中"}
            </span>
          </div>

          <div className="mt-4 rounded-md bg-white px-3 py-5 text-center text-2xl font-black text-slate-950">
            {isRevealed ? winnerName : activeName}
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {participants.map((playerId) => {
              const isActive = playerId === activePlayerId
              const isWinner = isRevealed && playerId === result.winner_player_id

              return (
                <div
                  key={playerId}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm font-bold transition",
                    isWinner
                      ? "border-emerald-300 bg-emerald-300 text-emerald-950"
                      : isActive && !isRevealed
                        ? "border-white bg-white text-slate-950"
                        : "border-white/10 bg-white/5 text-white"
                  )}
                >
                  {playerNameById(players, playerId)}
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      {isRevealed ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-md bg-emerald-50 p-3">
            <p className="text-xs font-black uppercase tracking-wide text-emerald-700">
              {isContested ? "ルーレット勝者" : "自動獲得"}
            </p>
            <p className="mt-2 text-base font-black text-emerald-950">{winnerName}</p>
          </div>
          <div className="rounded-md bg-amber-50 p-3">
            <p className="text-xs font-black uppercase tracking-wide text-amber-700">この国を獲得できなかった人</p>
            <p className="mt-2 text-base font-bold text-amber-950">
              {losers.length ? losers.map((playerId) => playerNameById(players, playerId)).join(", ") : "なし"}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm font-black text-emerald-800">
          ルーレットを表示中です。
        </p>
      )}
    </article>
  )
}
