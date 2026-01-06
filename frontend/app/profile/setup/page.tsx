'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'

// Essential clubs for initial setup (simplified list)
const ESSENTIAL_CLUBS = [
  'Driver',
  '3-wood',
  '5-wood',
  '3-iron',
  '4-iron',
  '5-iron',
  '6-iron',
  '7-iron',
  '8-iron',
  '9-iron',
  'Pitching wedge',
  'Sand wedge',
]

export default function ProfileSetup() {
  const router = useRouter()
  const [handicap, setHandicap] = useState<number>(18)
  const [clubDistances, setClubDistances] = useState<Record<string, number>>({})
  const [clubConfidence, setClubConfidence] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [checkingProfile, setCheckingProfile] = useState(true)

  useEffect(() => {
    // Check if profile already has data
    api.profile.get()
      .then((profile: any) => {
        if (profile.handicap && profile.club_ranges && Object.keys(profile.club_ranges).length > 0) {
          // Profile already set up, redirect to dashboard
          router.push('/dashboard')
        } else {
          // Initialize with existing data or defaults
          setHandicap(profile.handicap || 18)
          const savedRanges = profile.club_ranges || {}
          const savedConfidence = profile.club_confidence || {}
          const initializedDistances: Record<string, number> = {}
          const initializedConfidence: Record<string, number> = {}
          
          ESSENTIAL_CLUBS.forEach((club) => {
            const saved = savedRanges[club]
            if (typeof saved === 'number') {
              initializedDistances[club] = saved
            } else {
              initializedDistances[club] = 0
            }
                  const savedConf = savedConfidence[club]
                  if (typeof savedConf === 'number' && savedConf >= 0 && savedConf <= 5) {
                    initializedConfidence[club] = savedConf
                  } else {
                    initializedConfidence[club] = 3
                  }
          })
          
          setClubDistances(initializedDistances)
          setClubConfidence(initializedConfidence)
          setCheckingProfile(false)
        }
      })
      .catch(() => {
        // Profile doesn't exist or error, initialize with defaults
        const initializedDistances: Record<string, number> = {}
        const initializedConfidence: Record<string, number> = {}
        ESSENTIAL_CLUBS.forEach((club) => {
          initializedDistances[club] = 0
          initializedConfidence[club] = 3 // Default to 3 (middle)
        })
        setClubDistances(initializedDistances)
        setClubConfidence(initializedConfidence)
        setCheckingProfile(false)
      })
  }, [router])

  const handleSave = async () => {
    // Validate that at least some clubs are marked as "have" (confidence > 0)
    const hasClubs = Object.values(clubConfidence).some((confidence) => confidence > 0)
    
    if (!hasClubs) {
      toast.error('Please mark at least some clubs as part of your bag (not X\'d out)')
      return
    }

    setLoading(true)
    try {
      // Filter and send confidence values (0 = don't have, 1-5 = confidence levels)
      const clubConf: Record<string, number> = {}
      Object.entries(clubConfidence).forEach(([club, confidence]) => {
        if (confidence >= 0 && confidence <= 5) {
          clubConf[club] = confidence
        }
      })
      
      // Include clubs in club_ranges if they have confidence > 0 (even if distance is 0)
      // This ensures clubs are part of the bag
      const clubRanges: Record<string, number> = {}
      Object.entries(clubDistances).forEach(([club, distance]) => {
        const confidence = clubConfidence[club] ?? 3
        if (confidence > 0) {
          // Include club even if distance is 0 (user can update later)
          clubRanges[club] = distance || 0
        }
      })

      await api.profile.update({
        handicap,
        club_ranges: clubRanges, // Includes all clubs with confidence > 0, even if distance is 0
        club_confidence: clubConf,
      })
      toast.success('Profile set up successfully!')
      router.push('/dashboard')
    } catch (error: any) {
      toast.error(error.message || 'Failed to save profile')
    } finally {
      setLoading(false)
    }
  }

  const updateClubDistance = (club: string, value: number) => {
    const newDistances = { ...clubDistances }
    newDistances[club] = value
    setClubDistances(newDistances)
  }

  const updateClubConfidence = (club: string, value: number) => {
    const newConfidence = { ...clubConfidence }
    newConfidence[club] = value
    setClubConfidence(newConfidence)
  }

  if (checkingProfile) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <p className="text-gray-400">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card max-w-2xl w-full"
      >
        <h1 className="text-3xl font-bold gradient-text mb-2 text-center">
          Welcome to Golf Caddie!
        </h1>
        <p className="text-gray-400 text-center mb-8">
          Let's set up your profile to get personalized golf strategies
        </p>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Your Handicap
            </label>
            <input
              type="number"
              value={handicap}
              onChange={(e) => setHandicap(parseInt(e.target.value) || 0)}
              className="input-field max-w-xs"
              min="0"
              max="36"
              step="0.1"
              placeholder="18"
            />
            <p className="text-xs text-gray-400 mt-1">
              Your golf handicap helps us provide personalized recommendations
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold">Club Distances (yards)</h3>
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <button
                  type="button"
                  disabled
                  className="w-5 h-5 rounded bg-gray-700 flex items-center justify-center text-gray-400 cursor-default"
                >
                  <X className="w-3 h-3" />
                </button>
                <span>= I don't have this club</span>
              </div>
            </div>
            <p className="text-sm text-gray-400 mb-4">
              Enter your typical distance for each club and rate your confidence level (1-5). Use the <span className="inline-flex items-center gap-1"><span className="w-4 h-4 rounded bg-gray-700 flex items-center justify-center text-gray-400"><X className="w-3 h-3" /></span> button</span> to mark clubs you don't have. Clubs that aren't X'd out will be included in your bag even if you haven't entered a distance yet. This helps the AI caddie suggest the right club for each shot.
            </p>
            
            <div className="space-y-3">
              {ESSENTIAL_CLUBS.map((club) => {
                const distance = clubDistances[club] || 0
                const confidence = clubConfidence[club] ?? 3
                const hasClub = confidence !== 0
                return (
                  <div key={club} className={`p-4 rounded-lg transition-all ${hasClub ? 'bg-gray-800/50 border border-gray-700' : 'bg-gray-900/50 border border-gray-800 opacity-60'}`}>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className={`w-28 sm:w-32 text-sm font-medium ${hasClub ? 'text-gray-300' : 'text-gray-500 line-through'}`}>{club}</span>
                      <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                        <input
                          type="number"
                          value={distance || ''}
                          onChange={(e) => updateClubDistance(club, parseInt(e.target.value) || 0)}
                          className={`input-field w-20 sm:w-24 text-center ${!hasClub ? 'opacity-50 cursor-not-allowed' : ''}`}
                          placeholder="Distance"
                          min="0"
                          disabled={!hasClub}
                        />
                        <span className={`text-xs ${hasClub ? 'text-gray-500' : 'text-gray-600'}`}>yds</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateClubConfidence(club, hasClub ? 0 : 3)}
                        className={`w-7 h-7 rounded flex items-center justify-center transition-colors flex-shrink-0 ${
                          hasClub 
                            ? 'bg-gray-700 hover:bg-red-600 text-gray-400 hover:text-white border border-gray-600' 
                            : 'bg-red-700 hover:bg-red-600 text-white border border-red-600'
                        }`}
                        title={hasClub ? "I don't have this club" : 'I have this club'}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    {hasClub && (
                      <div className="flex items-center gap-2 mt-3">
                        <label className="text-xs text-gray-400 whitespace-nowrap">Confidence:</label>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((level) => {
                            let bgColor = ''
                            if (level === 1) bgColor = 'bg-red-600 hover:bg-red-700'
                            else if (level === 2) bgColor = 'bg-orange-600 hover:bg-orange-700'
                            else if (level === 3) bgColor = 'bg-yellow-600 hover:bg-yellow-700'
                            else if (level === 4) bgColor = 'bg-lime-600 hover:bg-lime-700'
                            else if (level === 5) bgColor = 'bg-green-600 hover:bg-green-700'
                            
                            return (
                              <button
                                key={level}
                                type="button"
                                onClick={() => updateClubConfidence(club, level)}
                                className={`w-8 h-8 rounded text-white text-xs font-semibold transition-colors ${
                                  confidence === level ? bgColor : 'bg-gray-600 hover:bg-gray-500'
                                } ${confidence === level ? 'ring-2 ring-white' : ''}`}
                              >
                                {level}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-700">
            <button
              onClick={handleSave}
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading ? 'Saving...' : 'Complete Setup'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-2">
              You can update these settings anytime in your profile
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

