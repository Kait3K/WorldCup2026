"use client"

import { FlagIcon } from "@/components/FlagIcon"
import { type Country } from "@/lib/countries"

type ConfirmPickModalProps = {
  country: Country
  isSubmitting: boolean
  error?: string
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmPickModal({ country, isSubmitting, error, onCancel, onConfirm }: ConfirmPickModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-slate-950/55 p-3 sm:items-center sm:justify-center">
      <div className="w-full rounded-lg bg-white p-5 shadow-soft sm:max-w-md">
        <div className="flex items-center gap-4">
          <FlagIcon country={country} className="h-12 w-16 text-5xl" />
          <div>
            <h2 className="break-words text-2xl font-black text-slate-950">{country.name}</h2>
            <p className="text-sm font-semibold text-slate-500">Group {country.group}</p>
          </div>
        </div>

        <p className="mt-6 text-base font-semibold text-slate-800">この国で確定しますか？</p>
        <p className="mt-2 text-sm text-slate-500">確定後、このラウンドの選択は変更できません。</p>

        {error ? (
          <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
            {error}
          </p>
        ) : null}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onCancel}
            className="rounded-md border border-slate-300 bg-white px-4 py-3 text-base font-bold text-slate-700"
          >
            戻る
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="rounded-md bg-emerald-700 px-4 py-3 text-base font-bold text-white disabled:bg-emerald-300"
          >
            {isSubmitting ? "保存中..." : "この国で確定する"}
          </button>
        </div>
      </div>
    </div>
  )
}
