'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowLeft, X, RotateCcw } from 'lucide-react'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'

// Standard golf clubs (excluding putter)
const STANDARD_CLUBS = [
  // Woods
  'Driver',
  '3-wood',
  '5-wood',
  '7-wood',
  // Hybrids
  '2-hybrid',
  '3-hybrid',
  '4-hybrid',
  '5-hybrid',
  // Irons
  '2-iron',
  '3-iron',
  '4-iron',
  '5-iron',
  '6-iron',
  '7-iron',
  '8-iron',
  '9-iron',
  // Wedges
  'Pitching wedge',
  'Gap wedge',
  'Sand wedge',
  'Lob wedge',
]

export default function Profile() {
  const [handicap, setHandicap] = useState<number>(18)
  const [clubDistances, setClubDistances] = useState<Record<string, number>>({})
  const [clubConfidence, setClubConfidence] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const hasInitialLoadRef = useRef(false)
  const clubDistancesRef = useRef(clubDistances)
  const clubConfidenceRef = useRef(clubConfidence)
  const handicapRef = useRef(handicap)

  // Keep refs in sync with state
  useEffect(() => {
    clubDistancesRef.current = clubDistances
    clubConfidenceRef.current = clubConfidence
    handicapRef.current = handicap
  }, [handicap, clubDistances, clubConfidence])

  useEffect(() => {
    // Load profile
    api.profile.get()
      .then((profile: any) => {
        setHandicap(profile.handicap || 18)
        // Initialize all clubs with saved distances or 0
        const savedRanges = profile.club_ranges || {}
        const savedConfidence = profile.club_confidence || {}
        const initializedDistances: Record<string, number> = {}
        const initializedConfidence: Record<string, number> = {}
        
        STANDARD_CLUBS.forEach((club) => {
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
        prevValuesRef.current = JSON.stringify({ handicap: profile.handicap || 18, clubDistances: initializedDistances, clubConfidence: initializedConfidence })
        hasInitialLoadRef.current = true
      })
      .catch(() => {
        // Initialize with zeros if profile doesn't exist
        const initializedDistances: Record<string, number> = {}
        const initializedConfidence: Record<string, number> = {}
        STANDARD_CLUBS.forEach((club) => {
          initializedDistances[club] = 0
          initializedConfidence[club] = 3 // Default to 3 (middle)
        })
        setClubDistances(initializedDistances)
        setClubConfidence(initializedConfidence)
        prevValuesRef.current = JSON.stringify({ handicap: 18, clubDistances: initializedDistances, clubConfidence: initializedConfidence })
        hasInitialLoadRef.current = true
      })
  }, [])

  const performSave = useCallback(async (showToast = true) => {
    setSaving(true)
    try {
      // Use refs to get the latest values
      const currentHandicap = handicapRef.current
      const currentClubDistances = clubDistancesRef.current
      const currentClubConfidence = clubConfidenceRef.current

      // Filter and send confidence values (0 = don't have, 1-5 = confidence levels)
      const clubConf: Record<string, number> = {}
      Object.entries(currentClubConfidence).forEach(([club, confidence]) => {
        if (confidence >= 0 && confidence <= 5) {
          clubConf[club] = confidence
        }
      })

      // Include clubs in club_ranges if they have confidence > 0 (even if distance is 0)
      // This ensures clubs are part of the bag
      const clubRanges: Record<string, number> = {}
      Object.entries(currentClubDistances).forEach(([club, distance]) => {
        const confidence = currentClubConfidence[club] ?? 3
        if (confidence > 0) {
          // Include club even if distance is 0 (user can update later)
          clubRanges[club] = distance || 0
        }
      })

      await api.profile.update({
        handicap: currentHandicap,
        club_ranges: clubRanges, // Includes all clubs with confidence > 0, even if distance is 0
        club_confidence: clubConf,
      })
      if (showToast) {
        toast.success('Profile updated successfully')
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }, [])

  const handleSave = useCallback(async (showToast = true) => {
    return performSave(showToast)
  }, [performSave])

  // Auto-save with debounce - track changes using a counter that increments on actual value changes
  const prevValuesRef = useRef<string>('')
  
  useEffect(() => {
    // Skip auto-save on initial load
    if (!hasInitialLoadRef.current) {
      return
    }

    // Create a serialized version of current values for comparison
    const currentValues = JSON.stringify({ handicap, clubDistances, clubConfidence })
    
    // Only trigger save if values actually changed
    if (currentValues === prevValuesRef.current) {
      return
    }
    
    prevValuesRef.current = currentValues

    // Clear existing timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current)
    }

    // Set new timeout for auto-save (2 seconds after last change)
    saveTimeoutRef.current = setTimeout(() => {
      performSave(false) // Auto-save without showing toast
    }, 2000)

    // Cleanup timeout on unmount
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current)
      }
    }
  }, [handicap, clubDistances, clubConfidence, performSave])

  const handleResetToDefault = async () => {
    if (!confirm('Reset all profile settings to defaults? This will set handicap to 18 and all clubs to default confidence (3).')) {
      return
    }

    const defaultDistances: Record<string, number> = {}
    const defaultConfidence: Record<string, number> = {}
    STANDARD_CLUBS.forEach((club) => {
      defaultDistances[club] = 0
      defaultConfidence[club] = 3
    })

    setHandicap(18)
    setClubDistances(defaultDistances)
    setClubConfidence(defaultConfidence)

    // Save immediately after reset
    setSaving(true)
    try {
      const clubConf: Record<string, number> = {}
      Object.entries(defaultConfidence).forEach(([club, confidence]) => {
        clubConf[club] = confidence
      })

      const clubRanges: Record<string, number> = {}
      Object.entries(defaultDistances).forEach(([club, distance]) => {
        const confidence = defaultConfidence[club] ?? 3
        if (confidence > 0) {
          clubRanges[club] = distance || 0
        }
      })

      await api.profile.update({
        handicap: 18,
        club_ranges: clubRanges,
        club_confidence: clubConf,
      })
      toast.success('Profile reset to defaults and saved')
    } catch (error: any) {
      toast.error(error.message || 'Failed to save reset profile')
    } finally {
      setSaving(false)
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

  const getClubCategory = (club: string): string => {
    if (club.includes('wood') || club === 'Driver') return 'Woods'
    if (club.includes('hybrid')) return 'Hybrids'
    if (club.includes('iron')) return 'Irons'
    if (club.includes('wedge')) return 'Wedges'
    return 'Other'
  }

  const clubsByCategory = STANDARD_CLUBS.reduce((acc, club) => {
    const category = getClubCategory(club)
    if (!acc[category]) acc[category] = []
    acc[category].push(club)
    return acc
  }, {} as Record<string, string[]>)

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold gradient-text">Profile Settings</h1>
          <button
            onClick={handleResetToDefault}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Default
          </button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card space-y-8"
        >
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Handicap
            </label>
            <input
              type="number"
              value={handicap}
              onChange={(e) => setHandicap(parseInt(e.target.value) || 0)}
              className="input-field max-w-xs"
              min="0"
              max="36"
              step="0.1"
            />
            <p className="text-xs text-gray-400 mt-1">
              Your golf handicap helps the AI caddie provide personalized recommendations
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
            <p className="text-sm text-gray-400 mb-6">
              Enter your typical distance for each club and rate your confidence level (1-5). Use the <span className="inline-flex items-center gap-1"><span className="w-4 h-4 rounded bg-gray-700 flex items-center justify-center text-gray-400"><X className="w-3 h-3" /></span> button</span> to mark clubs you don't have. Clubs that aren't X'd out will be included in your bag even if you haven't entered a distance yet. This helps the AI caddie suggest the right club for each shot.
            </p>
            
            <div className="space-y-8">
              {Object.entries(clubsByCategory).map(([category, clubs]) => (
                <div key={category}>
                  <h4 className="text-md font-semibold text-primary-400 mb-4 border-b border-gray-700 pb-2">
                    {category}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {clubs.map((club) => {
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
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-400">
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                  Auto-saving...
                </span>
              ) : (
                <span>Changes are saved automatically</span>
              )}
            </div>
            <button
              onClick={() => handleSave(true)}
              disabled={loading || saving}
              className="btn-primary px-6 py-2"
            >
              {loading || saving ? 'Saving...' : 'Save Now'}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

