'use client'

import { Ruler } from 'lucide-react'

interface DistanceInputProps {
  distances: {
    toPin?: number
    toHazard?: number
    toBunker?: number
  }
  onChange: (distances: any) => void
}

export function DistanceInput({ distances, onChange }: DistanceInputProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Ruler className="w-5 h-5 text-primary-400" />
        <h3 className="text-lg font-semibold">Distances</h3>
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Distance to Pin (yards)
        </label>
        <input
          type="number"
          value={distances.toPin || ''}
          onChange={(e) => onChange({ ...distances, toPin: parseInt(e.target.value) || 0 })}
          className="input-field"
          placeholder="e.g., 420"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Distance to Hazard (yards)
        </label>
        <input
          type="number"
          value={distances.toHazard || ''}
          onChange={(e) => onChange({ ...distances, toHazard: parseInt(e.target.value) || 0 })}
          className="input-field"
          placeholder="e.g., 280"
        />
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Distance to Bunker (yards)
        </label>
        <input
          type="number"
          value={distances.toBunker || ''}
          onChange={(e) => onChange({ ...distances, toBunker: parseInt(e.target.value) || 0 })}
          className="input-field"
          placeholder="e.g., 320"
        />
      </div>
    </div>
  )
}

