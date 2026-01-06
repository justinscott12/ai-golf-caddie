'use client'

import { motion } from 'framer-motion'
import { Target, MapPin, Flag } from 'lucide-react'

interface ShotTypeSelectorProps {
  activeShotType: string
  onShotTypeChange: (shotType: string) => void
}

const shotTypes = [
  { id: 'teebox', label: 'Teebox', icon: Target },
  { id: 'fairway', label: 'Fairway', icon: MapPin },
  { id: 'chip', label: 'Chip', icon: Flag },
]

export function ShotTypeSelector({ activeShotType, onShotTypeChange }: ShotTypeSelectorProps) {
  return (
    <div className="flex gap-2 mb-6">
      {shotTypes.map((shotType) => {
        const Icon = shotType.icon
        const isActive = activeShotType === shotType.id
        
        return (
          <button
            key={shotType.id}
            onClick={() => onShotTypeChange(shotType.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 ${
              isActive
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span className="text-sm font-medium">{shotType.label}</span>
          </button>
        )
      })}
    </div>
  )
}

