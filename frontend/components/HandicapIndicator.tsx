'use client'

interface HandicapIndicatorProps {
  handicap: number
}

export function HandicapIndicator({ handicap }: HandicapIndicatorProps) {
  const getTier = (hcp: number) => {
    if (hcp >= 15) return { label: 'High', color: 'bg-red-500/20 text-red-300 border-red-500/30' }
    if (hcp >= 8) return { label: 'Mid', color: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' }
    return { label: 'Low', color: 'bg-green-500/20 text-green-300 border-green-500/30' }
  }

  const tier = getTier(handicap)

  return (
    <span className={`inline-block px-2 py-1 rounded text-xs font-medium border ${tier.color}`}>
      {tier.label} HCP ({handicap})
    </span>
  )
}

