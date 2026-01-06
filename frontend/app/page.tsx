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
            
            // #region agent log
            fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:47',message:'Form submit started',data:{isLogin,email:email.substring(0,5)+'...',hasPassword:!!password},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
            // #endregion
            
            try {
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:52',message:'Calling API',data:{endpoint:isLogin?'/auth/login':'/auth/register',apiUrl:process.env.NEXT_PUBLIC_API_URL||'http://localhost:8000'},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
              // #endregion
              
              const result = isLogin 
                ? await api.auth.login(email, password)
                : await api.auth.register(email, password)
              
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:60',message:'API call succeeded',data:{hasToken:!!result.access_token,tokenType:result.token_type},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
              // #endregion
              
              if (result.access_token) {
                localStorage.setItem('token', result.access_token)
                
                // #region agent log
                fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:66',message:'Token stored in localStorage',data:{tokenLength:result.access_token.length},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
                // #endregion
                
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
              // #region agent log
              fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:72',message:'API call failed',data:{error:error.message,errorType:error.constructor.name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'B'})}).catch(()=>{});
              // #endregion
              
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

