'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import toast from 'react-hot-toast'
import { Target, Wind, AlertTriangle, ArrowRight, CheckCircle, ArrowLeft } from 'lucide-react'

export default function Strategy() {
  const router = useRouter()
  const [par, setPar] = useState<number>(4)
  const [yardage, setYardage] = useState<number>(400)
  const [hazards, setHazards] = useState<Array<{ type: string; location: string }>>([])
  const [hazardType, setHazardType] = useState<string>('')
  const [hazardLocation, setHazardLocation] = useState<string>('')
  const [wind, setWind] = useState<string>('')
  const [lieConditions, setLieConditions] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [strategy, setStrategy] = useState<any>(null)
  const [holeNumber, setHoleNumber] = useState<number>(1)
  const [currentRoundHoles, setCurrentRoundHoles] = useState<Array<{hole_number: number, strategy: any, feedback_text?: string}>>([])
  const [showFeedbackModal, setShowFeedbackModal] = useState(false)
  const [gameFeedback, setGameFeedback] = useState<string>('')
  const [strategyFeedback, setStrategyFeedback] = useState<string>('')
  const [showEndRoundModal, setShowEndRoundModal] = useState(false)
  const [showRoundFeedbackModal, setShowRoundFeedbackModal] = useState(false)
  const [roundFeedbackText, setRoundFeedbackText] = useState<string>('')
  const [courseName, setCourseName] = useState<string>('')

  const addHazard = () => {
    if (hazardType && hazardLocation) {
      setHazards([...hazards, { type: hazardType, location: hazardLocation }])
      setHazardType('')
      setHazardLocation('')
    }
  }

  const removeHazard = (index: number) => {
    setHazards(hazards.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    if (!par || !yardage) {
      toast.error('Please enter par and yardage')
      return
    }

    setLoading(true)
    try {
      // Convert hazards array to array format for API
      const hazardsArray = hazards.length > 0 ? hazards.map(h => ({ type: h.type, location: h.location })) : undefined
      
      const result = await api.strategy.get({
        par,
        yardage,
        hazards: hazardsArray,
        wind: wind || undefined,
        lie_conditions: lieConditions || undefined,
      })
      setStrategy(result)
      toast.success('Strategy generated!')
    } catch (error: any) {
      toast.error(error.message || 'Failed to generate strategy')
    } finally {
      setLoading(false)
    }
  }

  const handleNextHole = () => {
    if (!strategy) {
      toast.error('Please generate a strategy first')
      return
    }
    // Save current hole data
    const currentHoleData = {
      hole_number: holeNumber,
      strategy: strategy,
    }
    setCurrentRoundHoles([...currentRoundHoles, currentHoleData])
    // Show feedback modal
    setShowFeedbackModal(true)
  }

  const resetFormForNextHole = () => {
    // Clear all form fields for next hole
    setStrategy(null)
    setPar(4)
    setYardage(400)
    setHazards([])
    setWind('')
    setLieConditions('')
    setGameFeedback('')
    setStrategyFeedback('')
    setHoleNumber(holeNumber + 1)
    toast.success(`Moving to hole ${holeNumber + 1}`)
  }

  const handleFeedbackSubmit = () => {
    // Validate feedback
    if (!gameFeedback.trim() || !strategyFeedback.trim()) {
      toast.error('Please provide feedback for both questions')
      return
    }
    
    // Combine feedback into a single text
    const combinedFeedback = `Game performance: ${gameFeedback.trim()}\n\nStrategy feedback: ${strategyFeedback.trim()}`
    
    // Update current hole with feedback
    const updatedHoles = [...currentRoundHoles]
    updatedHoles[updatedHoles.length - 1].feedback_text = combinedFeedback
    setCurrentRoundHoles(updatedHoles)
    
    // Move to next hole and reset form
    resetFormForNextHole()
    setShowFeedbackModal(false)
  }

  const handleSkipFeedback = () => {
    // Move to next hole without feedback, but still reset form
    resetFormForNextHole()
    setShowFeedbackModal(false)
  }

  const handleEndRound = () => {
    if (currentRoundHoles.length === 0) {
      toast.error('No holes to save')
      return
    }
    // Show round feedback modal first
    setShowRoundFeedbackModal(true)
  }

  const handleRoundFeedbackSubmit = () => {
    // Close round feedback modal and show end round modal
    setShowRoundFeedbackModal(false)
    setShowEndRoundModal(true)
  }

  const handleSaveRound = async () => {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:140',message:'handleSaveRound called',data:{courseName,courseNameLength:courseName.trim().length,holesCount:currentRoundHoles.length,hasRoundFeedback:!!roundFeedbackText.trim()},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion
    
    if (!courseName.trim()) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:143',message:'Course name validation failed',data:{courseName},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'D'})}).catch(()=>{});
      // #endregion
      toast.error('Please enter a course name')
      return
    }

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:147',message:'Starting API call',data:{payload:{course_name:courseName,holesCount:currentRoundHoles.length,round_feedback_text:roundFeedbackText.trim()||undefined}},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
    // #endregion

    try {
      const response = await api.rounds.create({
        course_name: courseName,
        holes: currentRoundHoles,
        round_feedback_text: roundFeedbackText.trim() || undefined,
      })
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:152',message:'API call succeeded',data:{responseId:response?.id,response},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      toast.success('Round saved successfully!')
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:155',message:'Before reset and navigation',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      handleEndRoundWithoutSaving()
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:157',message:'Navigating to dashboard',data:{},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      router.push('/dashboard')
    } catch (error: any) {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/6fb006c7-0a3a-48f9-83b5-0c0f6c305f1d',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/strategy/page.tsx:160',message:'API call failed',data:{errorMessage:error?.message,errorString:String(error),errorType:error?.constructor?.name},timestamp:Date.now(),sessionId:'debug-session',runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      toast.error(error.message || 'Failed to save round')
    }
  }

  const handleEndRoundWithoutSaving = () => {
    // Reset everything without saving
    setHoleNumber(1)
    setCurrentRoundHoles([])
    setStrategy(null)
    setPar(4)
    setYardage(400)
    setHazards([])
    setWind('')
    setLieConditions('')
    setCourseName('')
    setRoundFeedbackText('')
    setShowEndRoundModal(false)
    setShowRoundFeedbackModal(false)
    toast.success('Round ended')
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
            <div className="text-right">
              <p className="text-2xl font-bold text-green-400">Hole {holeNumber}</p>
              {currentRoundHoles.length > 0 && (
                <p className="text-sm text-gray-400">{currentRoundHoles.length} holes completed</p>
              )}
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-bold mb-2">Hole Strategy</h1>
            <p className="text-gray-400">Enter hole details to get a personalized strategy</p>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Form */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-800 rounded-lg p-6"
          >
            <h2 className="text-2xl font-semibold mb-6">Hole Information</h2>

            <div className="space-y-4">
              {/* Par and Yardage */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Par
                  </label>
                  <select
                    value={par}
                    onChange={(e) => setPar(parseInt(e.target.value))}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white"
                  >
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Yardage
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={yardage || ''}
                    onChange={(e) => {
                      const val = e.target.value
                      setYardage(val === '' ? 0 : parseInt(val) || 0)
                    }}
                    className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white"
                  />
                </div>
              </div>

              {/* Hazards */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <AlertTriangle className="inline w-4 h-4 mr-2" />
                  Hazards
                </label>
                {hazards.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {hazards.map((hazard, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between bg-gray-700 px-3 py-2 rounded-lg"
                      >
                        <span className="text-sm text-gray-200">
                          <span className="font-medium">{hazard.type}</span>: {hazard.location}
                        </span>
                        <button
                          onClick={() => removeHazard(index)}
                          className="text-red-400 hover:text-red-300 text-sm font-medium px-2"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Type"
                      value={hazardType}
                      onChange={(e) => setHazardType(e.target.value)}
                      className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400"
                    />
                    <input
                      type="text"
                      placeholder="Location"
                      value={hazardLocation}
                      onChange={(e) => setHazardLocation(e.target.value)}
                      className="px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400"
                    />
                  </div>
                  <button
                    onClick={addHazard}
                    disabled={!hazardType || !hazardLocation}
                    className="w-full px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed rounded-lg transition-colors text-sm"
                  >
                    Add Hazard
                  </button>
                </div>
              </div>

              {/* Wind */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  <Wind className="inline w-4 h-4 mr-2" />
                  Wind Conditions
                </label>
                <select
                  value={wind}
                  onChange={(e) => setWind(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white"
                >
                  <option value="">None</option>
                  <option value="calm">Calm</option>
                  <option value="light">Light (5-10 mph)</option>
                  <option value="moderate">Moderate (10-15 mph)</option>
                  <option value="strong">Strong (15-20 mph)</option>
                  <option value="very strong">Very Strong (20+ mph)</option>
                </select>
              </div>

              {/* Fairway Shape */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Fairway Shape
                </label>
                <input
                  type="text"
                  placeholder="e.g., Dogleg right, Straight, Dogleg left"
                  value={lieConditions}
                  onChange={(e) => setLieConditions(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400"
                />
              </div>

              {/* Submit Button */}
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold transition-colors"
              >
                {loading ? 'Generating Strategy...' : 'Get Strategy'}
              </button>

              {/* Next Hole Button */}
              {strategy && (
                <button
                  onClick={handleNextHole}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-5 h-5" />
                  Next Hole
                </button>
              )}

              {/* End Round Button */}
              {currentRoundHoles.length > 0 && (
                <button
                  onClick={handleEndRound}
                  className="w-full py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-5 h-5" />
                  End Round
                </button>
              )}
            </div>
          </motion.div>

          {/* Strategy Results */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-gray-800 rounded-lg p-6"
          >
            <h2 className="text-2xl font-semibold mb-6">Strategy</h2>

            {strategy ? (
              <div className="space-y-6">
                {/* Teebox Strategy */}
                <div className="bg-gray-700 rounded-lg p-4">
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <Target className="w-5 h-5 mr-2 text-green-400" />
                    Teebox Strategy
                  </h3>
                  <div className="space-y-2">
                    <div>
                      <span className="text-gray-400">Club: </span>
                      <span className="font-medium">{strategy.teebox_strategy.club}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Target: </span>
                      <span>{strategy.teebox_strategy.target}</span>
                    </div>
                    <div>
                      <span className="text-gray-400">Reasoning: </span>
                      <p className="text-gray-300 mt-1">{strategy.teebox_strategy.reasoning}</p>
                    </div>
                  </div>
                </div>

                {/* Fairway Strategy */}
                {strategy.fairway_strategy && (
                  <div className="bg-gray-700 rounded-lg p-4">
                    <h3 className="text-lg font-semibold mb-3">Fairway Strategy</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-gray-400">Club: </span>
                        <span className="font-medium">{strategy.fairway_strategy.club}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Target: </span>
                        <span>{strategy.fairway_strategy.target}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Reasoning: </span>
                        <p className="text-gray-300 mt-1">{strategy.fairway_strategy.reasoning}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Chip Strategy */}
                {strategy.chip_strategy && (
                  <div className="bg-gray-700 rounded-lg p-4">
                    <h3 className="text-lg font-semibold mb-3">Chip/Approach Strategy</h3>
                    <div className="space-y-2">
                      <div>
                        <span className="text-gray-400">Club: </span>
                        <span className="font-medium">{strategy.chip_strategy.club}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Target: </span>
                        <span>{strategy.chip_strategy.target}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Reasoning: </span>
                        <p className="text-gray-300 mt-1">{strategy.chip_strategy.reasoning}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Target className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p>Enter hole information and click "Get Strategy" to see recommendations</p>
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold mb-4">How did this hole go?</h2>
            <p className="text-gray-400 mb-6">Your feedback helps improve the AI caddie</p>
            
            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  How did your game go on this hole? *
                </label>
                <textarea
                  value={gameFeedback}
                  onChange={(e) => setGameFeedback(e.target.value)}
                  placeholder="Describe how you played this hole, what went well, what didn't..."
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 min-h-[100px] resize-y"
                  rows={4}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  How did the AI strategy help or not help? *
                </label>
                <textarea
                  value={strategyFeedback}
                  onChange={(e) => setStrategyFeedback(e.target.value)}
                  placeholder="Was the strategy helpful? What worked? What didn't? How could it be improved?"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 min-h-[100px] resize-y"
                  rows={4}
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleFeedbackSubmit}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
              >
                Submit & Continue
              </button>
              <button
                onClick={handleSkipFeedback}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Skip
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Round Feedback Modal */}
      {showRoundFeedbackModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
          >
            <h2 className="text-2xl font-bold mb-4">Round Complete!</h2>
            <p className="text-gray-400 mb-6">How did the AI caddie help you throughout the round?</p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Overall Round Feedback (Optional)
              </label>
              <textarea
                value={roundFeedbackText}
                onChange={(e) => setRoundFeedbackText(e.target.value)}
                placeholder="Share your overall thoughts about how the AI caddie performed throughout the round..."
                className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white placeholder-gray-400 min-h-[120px] resize-y"
                rows={5}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleRoundFeedbackSubmit}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
              >
                Continue
              </button>
              <button
                onClick={() => {
                  setShowRoundFeedbackModal(false)
                  setRoundFeedbackText('')
                  setShowEndRoundModal(true)
                }}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Skip
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* End Round Modal */}
      {showEndRoundModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4"
          >
            <h2 className="text-2xl font-bold mb-4">End Round</h2>
            <p className="text-gray-400 mb-4">
              Save this round with {currentRoundHoles.length} holes to your profile?
            </p>
            
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Course Name
              </label>
              <input
                type="text"
                value={courseName}
                onChange={(e) => setCourseName(e.target.value)}
                placeholder="Enter course name"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-white"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSaveRound}
                className="flex-1 py-2 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
              >
                Save Round
              </button>
              <button
                onClick={() => {
                  handleEndRoundWithoutSaving()
                  router.push('/dashboard')
                }}
                className="flex-1 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold"
              >
                End Without Saving
              </button>
              <button
                onClick={() => setShowEndRoundModal(false)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

