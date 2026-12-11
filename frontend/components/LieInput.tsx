'use client'

import { motion } from 'framer-motion'
import { Sprout, Mountain, Waves } from 'lucide-react'

interface LieInputProps {
  lie: {
    type?: string
    quality?: string
  }
  onChange: (lie: any) => void
}

const lieTypes = [
  { id: 'fairway', label: 'Fairway', icon: Sprout, color: 'bg-green-500/20 border-green-500/30' },
  { id: 'rough', label: 'Rough', icon: Mountain, color: 'bg-yellow-500/20 border-yellow-500/30' },
  { id: 'sand', label: 'Sand', icon: Waves, color: 'bg-amber-500/20 border-amber-500/30' },
]

const qualityOptions = ['Excellent', 'Good', 'Average', 'Poor']

export function LieInput({ lie, onChange }: LieInputProps) {
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold mb-4">Ball Lie</h3>
      
      <div className="grid grid-cols-3 gap-3 mb-4">
        {lieTypes.map((lieType) => {
          const Icon = lieType.icon
          const isActive = lie.type === lieType.id
          
          return (
            <motion.button
              key={lieType.id}
              onClick={() => onChange({ ...lie, type: lieType.id })}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`p-4 rounded-lg border transition-all ${
                isActive
                  ? `${lieType.color} border-opacity-50`
                  : 'bg-gray-800 border-gray-700'
              }`}
            >
              <Icon className="w-6 h-6 mx-auto mb-2" />
              <span className="text-xs">{lieType.label}</span>
            </motion.button>
          )
        })}
      </div>
      
      <div>
        <label className="block text-sm font-medium text-gray-300 mb-2">
          Lie Quality
        </label>
        <select
          value={lie.quality || ''}
          onChange={(e) => onChange({ ...lie, quality: e.target.value })}
          className="input-field"
        >
          <option value="">Select quality</option>
          {qualityOptions.map(quality => (
            <option key={quality} value={quality.toLowerCase()}>{quality}</option>
          ))}
        </select>
      </div>
    </div>
  )
}

