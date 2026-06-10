"use client"

import { useMemo, useState } from "react"
import { FlagIcon } from "@/components/FlagIcon"
import { countries, groupLabels, type Country } from "@/lib/countries"
import { cn } from "@/lib/utils"

type CountryPickerProps = {
  claimedCountryCodes: Set<string>
  disabled?: boolean
  onChoose: (country: Country) => void
}

export function CountryPicker({ claimedCountryCodes, disabled = false, onChoose }: CountryPickerProps) {
  const [activeTab, setActiveTab] = useState("All")
  const tabs = useMemo(() => ["All", ...groupLabels.map((group) => `Group ${group}`)], [])
  const visibleCountries = countries.filter((country) => activeTab === "All" || activeTab.endsWith(country.group))

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={cn(
              "min-w-0 rounded-md border px-3 py-2 text-sm font-semibold transition",
              activeTab === tab
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="max-h-[58dvh] overflow-y-auto pr-1 sm:max-h-[62dvh]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleCountries.map((country) => {
            const claimed = claimedCountryCodes.has(country.code)

            return (
              <button
                key={country.code}
                type="button"
                disabled={disabled || claimed}
                onClick={() => onChoose(country)}
                className={cn(
                  "min-h-24 rounded-lg border bg-white p-4 text-left shadow-sm transition",
                  "focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2",
                  claimed
                    ? "border-slate-200 bg-slate-100 text-slate-400"
                    : "border-slate-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-soft",
                  disabled && !claimed ? "opacity-60" : ""
                )}
              >
                <div className="flex items-start gap-3">
                  <FlagIcon country={country} className="h-8 w-11 text-3xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-base font-bold text-slate-950">{country.name}</span>
                    <span className="mt-1 block text-sm font-medium text-slate-500">Group {country.group}</span>
                    {claimed ? (
                      <span className="mt-2 inline-flex rounded-md bg-slate-200 px-2 py-1 text-xs font-semibold text-slate-600">
                        獲得済み
                      </span>
                    ) : null}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
