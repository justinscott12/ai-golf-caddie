'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import { useRouter } from 'next/navigation'

export default function Home() {
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card max-w-md w-full"
      >
        <h1 className="text-4xl font-bold mb-6 text-center">
          <span className="gradient-text">Golf Caddie</span>
        </h1>
        <p className="text-gray-300 text-center mb-8">
          Personalized AI golf strategy for every shot
        </p>

        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-2 rounded-lg transition-all ${
              isLogin
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-2 rounded-lg transition-all ${
              !isLogin
                ? 'bg-primary-600 text-white shadow-lg'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form 
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setLoading(true)

            try {
              
              const result = isLogin 
                ? await api.auth.login(email, password)
                : await api.auth.register(email, password)

              if (result.access_token) {
                localStorage.setItem('token', result.access_token)

                toast.success(isLogin ? 'Logged in successfully!' : 'Account created!')
                
                // For new registrations, check if profile needs setup
                if (!isLogin) {
                  // Check if profile has handicap and club ranges
                  try {
                    const profile = await api.profile.get()
                    const hasSetup = profile.handicap && profile.club_ranges && Object.keys(profile.club_ranges).length > 0
                    if (!hasSetup) {
                      router.push('/profile/setup')
                      return
                    }
                  } catch (error) {
                    // Profile doesn't exist or error, redirect to setup
                    router.push('/profile/setup')
                    return
                  }
                }
                
                router.push('/dashboard')
              }
            } catch (error: any) {
              
              toast.error(error.message || 'Authentication failed')
            } finally {
              setLoading(false)
            }
          }}
        >
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="your@email.com"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading ? 'Loading...' : (isLogin ? 'Login' : 'Sign Up')}
          </button>
        </form>
      </motion.div>
    </div>
  )
}

