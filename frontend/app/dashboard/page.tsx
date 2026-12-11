'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Settings, Target, Calendar, MapPin } from 'lucide-react'
import { api } from '@/lib/api'

interface Round {
  id: number
  course_name: string
  round_date: string
  status: string
}

export default function Dashboard() {
  const router = useRouter()
  const [rounds, setRounds] = useState<Round[]>([])
  const [loadingRounds, setLoadingRounds] = useState(true)

  useEffect(() => {
    
    // Check if profile needs setup
    api.profile.get()
      .then((profile: any) => {
        const hasSetup = profile.handicap && profile.club_ranges && Object.keys(profile.club_ranges).length > 0
        if (!hasSetup) {
          router.push('/profile/setup')
          return
        }
        
        // Fetch rounds after profile is confirmed
        api.rounds.list()
          .then((roundsData: Round[]) => {
            setRounds(roundsData)
            setLoadingRounds(false)
          })
          .catch((error: any) => {
            console.error('Failed to fetch rounds:', error)
            setLoadingRounds(false)
          })
      })
      .catch(() => {
        // Profile error, redirect to setup
        router.push('/profile/setup')
      })
  }, [router])

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold gradient-text">Dashboard</h1>
          <div className="flex items-center gap-3">
            <Link href="/profile" className="btn-secondary flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Profile
            </Link>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-2">Welcome back!</h2>
          <p className="text-gray-400">Get personalized strategy for any hole.</p>
        </div>
              
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link href="/strategy">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-gray-800 p-6 rounded-lg hover:bg-gray-750 transition-colors"
            >
              <h2 className="text-xl font-semibold mb-2 flex items-center">
                <Target className="w-6 h-6 mr-2 text-green-400" />
                Get Hole Strategy
              </h2>
              <p className="text-gray-400">Get personalized strategy for any hole</p>
            </motion.div>
          </Link>

          <Link href="/profile">
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="bg-gray-800 p-6 rounded-lg hover:bg-gray-750 transition-colors"
            >
              <h2 className="text-xl font-semibold mb-2 flex items-center">
                <Settings className="w-6 h-6 mr-2 text-blue-400" />
                View Profile
              </h2>
              <p className="text-gray-400">Manage your handicap and club distances</p>
            </motion.div>
          </Link>
        </div>

        {/* Recent Rounds Section */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Recent Rounds</h2>
          {loadingRounds ? (
            <p className="text-gray-400">Loading rounds...</p>
          ) : rounds.length === 0 ? (
            <div className="bg-gray-800 p-6 rounded-lg">
              <p className="text-gray-400">No rounds saved yet. Start a round to see it here!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {rounds.map((round) => (
                <motion.div
                  key={round.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gray-800 p-4 rounded-lg hover:bg-gray-750 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <MapPin className="w-4 h-4 text-green-400" />
                        <h3 className="font-semibold text-lg">{round.course_name}</h3>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-400">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span>{new Date(round.round_date).toLocaleDateString()}</span>
                        </div>
                        <span className={`px-2 py-1 rounded text-xs ${
                          round.status === 'completed' 
                            ? 'bg-green-600/20 text-green-400' 
                            : 'bg-blue-600/20 text-blue-400'
                        }`}>
                          {round.status}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
