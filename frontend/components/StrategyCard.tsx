'use client'

import { motion } from 'framer-motion'
import { HandicapIndicator } from './HandicapIndicator'

interface StrategyCardProps {
  club: string
  target: string
  reasoning: string
  handicap?: number
  className?: string
}

export function StrategyCard({ club, target, reasoning, handicap, className }: StrategyCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card ${className || ''}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-2xl font-bold gradient-text mb-2">{club}</h3>
          {handicap !== undefined && <HandicapIndicator handicap={handicap} />}
        </div>
      </div>
      
      <div className="space-y-3">
        <div>
          <p className="text-sm text-gray-400 mb-1">Target</p>
          <p className="text-white">{target}</p>
        </div>
        
        <div>
          <p className="text-sm text-gray-400 mb-1">Reasoning</p>
          <p className="text-gray-300 text-sm">{reasoning}</p>
        </div>
      </div>
    </motion.div>
  )
}

