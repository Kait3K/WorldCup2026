export type Country = {
  name: string
  code: string
  flag: string
  group: string
  flagImage?: string
}

export const countries: Country[] = [
  { name: "Mexico", code: "MX", flag: "🇲🇽", group: "A" },
  { name: "South Africa", code: "ZA", flag: "🇿🇦", group: "A" },
  { name: "South Korea", code: "KR", flag: "🇰🇷", group: "A" },
  { name: "Czechia", code: "CZ", flag: "🇨🇿", group: "A" },

  { name: "Canada", code: "CA", flag: "🇨🇦", group: "B" },
  { name: "Bosnia and Herzegovina", code: "BA", flag: "🇧🇦", group: "B" },
  { name: "Qatar", code: "QA", flag: "🇶🇦", group: "B" },
  { name: "Switzerland", code: "CH", flag: "🇨🇭", group: "B" },

  { name: "Brazil", code: "BR", flag: "🇧🇷", group: "C" },
  { name: "Morocco", code: "MA", flag: "🇲🇦", group: "C" },
  { name: "Haiti", code: "HT", flag: "🇭🇹", group: "C" },
  { name: "Scotland", code: "GB-SCT", flag: "🏴", group: "C", flagImage: "/flags/scotland.svg" },

  { name: "United States", code: "US", flag: "🇺🇸", group: "D" },
  { name: "Paraguay", code: "PY", flag: "🇵🇾", group: "D" },
  { name: "Australia", code: "AU", flag: "🇦🇺", group: "D" },
  { name: "Türkiye", code: "TR", flag: "🇹🇷", group: "D" },

  { name: "Germany", code: "DE", flag: "🇩🇪", group: "E" },
  { name: "Curaçao", code: "CW", flag: "🇨🇼", group: "E" },
  { name: "Côte d'Ivoire", code: "CI", flag: "🇨🇮", group: "E" },
  { name: "Ecuador", code: "EC", flag: "🇪🇨", group: "E" },

  { name: "Netherlands", code: "NL", flag: "🇳🇱", group: "F" },
  { name: "Japan", code: "JP", flag: "🇯🇵", group: "F" },
  { name: "Sweden", code: "SE", flag: "🇸🇪", group: "F" },
  { name: "Tunisia", code: "TN", flag: "🇹🇳", group: "F" },

  { name: "Belgium", code: "BE", flag: "🇧🇪", group: "G" },
  { name: "Egypt", code: "EG", flag: "🇪🇬", group: "G" },
  { name: "IR Iran", code: "IR", flag: "🇮🇷", group: "G" },
  { name: "New Zealand", code: "NZ", flag: "🇳🇿", group: "G" },

  { name: "Spain", code: "ES", flag: "🇪🇸", group: "H" },
  { name: "Cabo Verde", code: "CV", flag: "🇨🇻", group: "H" },
  { name: "Saudi Arabia", code: "SA", flag: "🇸🇦", group: "H" },
  { name: "Uruguay", code: "UY", flag: "🇺🇾", group: "H" },

  { name: "France", code: "FR", flag: "🇫🇷", group: "I" },
  { name: "Senegal", code: "SN", flag: "🇸🇳", group: "I" },
  { name: "Iraq", code: "IQ", flag: "🇮🇶", group: "I" },
  { name: "Norway", code: "NO", flag: "🇳🇴", group: "I" },

  { name: "Argentina", code: "AR", flag: "🇦🇷", group: "J" },
  { name: "Algeria", code: "DZ", flag: "🇩🇿", group: "J" },
  { name: "Austria", code: "AT", flag: "🇦🇹", group: "J" },
  { name: "Jordan", code: "JO", flag: "🇯🇴", group: "J" },

  { name: "Portugal", code: "PT", flag: "🇵🇹", group: "K" },
  { name: "DR Congo", code: "CD", flag: "🇨🇩", group: "K" },
  { name: "Uzbekistan", code: "UZ", flag: "🇺🇿", group: "K" },
  { name: "Colombia", code: "CO", flag: "🇨🇴", group: "K" },

  { name: "England", code: "GB-ENG", flag: "🏴", group: "L", flagImage: "/flags/england.svg" },
  { name: "Croatia", code: "HR", flag: "🇭🇷", group: "L" },
  { name: "Ghana", code: "GH", flag: "🇬🇭", group: "L" },
  { name: "Panama", code: "PA", flag: "🇵🇦", group: "L" }
]

export const groupLabels = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"]

export function getCountryByCode(code: string) {
  return countries.find((country) => country.code === code)
}
