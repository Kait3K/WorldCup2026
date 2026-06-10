"use client"

import Link from "next/link"
import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { makeRoomUrl, normalizeRoomCode } from "@/lib/utils"

type CreatedRoom = {
  code: string
}

export default function HomePage() {
  const router = useRouter()
  const [joinCode, setJoinCode] = useState("")
  const [createdRoom, setCreatedRoom] = useState<CreatedRoom | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState("")

  async function createRoom() {
    setError("")
    setIsCreating(true)

    const response = await fetch("/api/rooms/create", { method: "POST" })
    const payload = await response.json()
    setIsCreating(false)

    if (!response.ok) {
      setError(payload.error ?? "部屋を作成できませんでした。")
      return
    }

    setCreatedRoom({ code: payload.room.code })
  }

  function joinRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = normalizeRoomCode(joinCode)

    if (!code) {
      setError("部屋コードを入力してください。")
      return
    }

    router.push(`/room/${code}/join`)
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 py-6 sm:py-10">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-soft sm:p-8">
        <p className="text-sm font-black uppercase tracking-wide text-emerald-700">World Cup 2026 Draft</p>
        <p className="mt-4 text-base leading-7 text-slate-600">
          4ラウンドで国を秘密選択し、全員が選び終わったら一斉公開。同じ国を選んだら国ごとに抽選して、勝者だけが獲得します。
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-[1fr_auto]">
          <button
            type="button"
            onClick={createRoom}
            disabled={isCreating}
            className="rounded-md bg-emerald-700 px-5 py-4 text-lg font-black text-white shadow-sm transition hover:bg-emerald-800 disabled:bg-emerald-300"
          >
            {isCreating ? "作成中..." : "部屋を作成する"}
          </button>

          <form onSubmit={joinRoom} className="grid grid-cols-[1fr_auto] gap-2">
            <input
              value={joinCode}
              onChange={(event) => setJoinCode(event.target.value)}
              placeholder="部屋コード"
              className="min-w-0 rounded-md border border-slate-300 bg-white px-4 py-4 text-base font-bold uppercase outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
            />
            <button
              type="submit"
              className="rounded-md border border-slate-300 bg-white px-4 py-4 text-base font-black text-slate-800 hover:border-emerald-400"
            >
              参加
            </button>
          </form>
        </div>

        {error ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}

        {createdRoom ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-sm font-bold text-emerald-900">部屋を作成しました</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="rounded-md bg-white px-4 py-3 text-center text-3xl font-black tracking-widest text-slate-950">
                {createdRoom.code}
              </div>
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-slate-700">{makeRoomUrl(createdRoom.code)}</p>
                <Link
                  href={`/room/${createdRoom.code}/join`}
                  className="mt-3 inline-flex rounded-md bg-slate-950 px-4 py-3 text-sm font-black text-white"
                >
                  名前を入力して入室
                </Link>
              </div>
            </div>
          </div>
        ) : null}
      </section>
    </main>
  )
}
