import { getCountryByCode, type Country } from "@/lib/countries"
import { cn } from "@/lib/utils"

type FlagIconProps = {
  country?: Country
  code?: string
  className?: string
}

export function FlagIcon({ country, code, className }: FlagIconProps) {
  const resolvedCountry = country ?? (code ? getCountryByCode(code) : undefined)

  if (resolvedCountry?.flagImage) {
    return (
      <img
        src={resolvedCountry.flagImage}
        alt=""
        aria-hidden="true"
        className={cn("inline-block rounded-sm object-cover ring-1 ring-slate-200", className)}
      />
    )
  }

  return (
    <span className={cn("inline-flex items-center justify-center leading-none", className)} aria-hidden="true">
      {resolvedCountry?.flag ?? "🏳️"}
    </span>
  )
}
