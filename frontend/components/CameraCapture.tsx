'use client'

import { useState, useRef } from 'react'
import { Camera, X, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface CameraCaptureProps {
  onCapture: (base64: string) => void
  onCancel?: () => void
}

export function CameraCapture({ onCapture, onCancel }: CameraCaptureProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }, // Use back camera on mobile
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setIsOpen(true)
      }
    } catch (error) {
      console.error('Error accessing camera:', error)
      alert('Unable to access camera. Please check permissions.')
    }
  }

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas')
      canvas.width = videoRef.current.videoWidth
      canvas.height = videoRef.current.videoHeight
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0)
        const base64 = canvas.toDataURL('image/jpeg')
        setPreview(base64)
        stopCamera()
      }
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop())
      streamRef.current = null
    }
    setIsOpen(false)
  }

  const confirmPhoto = () => {
    if (preview) {
      onCapture(preview)
      setPreview(null)
    }
  }

  const cancelPhoto = () => {
    setPreview(null)
    if (onCancel) {
      onCancel()
    }
  }

  if (preview) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex items-center justify-center">
        <div className="relative max-w-md w-full p-4">
          <img src={preview} alt="Preview" className="w-full rounded-lg" />
          <div className="flex gap-4 mt-4">
            <button
              onClick={cancelPhoto}
              className="flex-1 btn-secondary flex items-center justify-center gap-2"
            >
              <X className="w-4 h-4" />
              Retake
            </button>
            <button
              onClick={confirmPhoto}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              <Check className="w-4 h-4" />
              Use Photo
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (isOpen) {
    return (
      <div className="fixed inset-0 bg-black z-50 flex flex-col">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="flex-1 w-full object-cover"
        />
        <div className="p-4 bg-gray-900">
          <div className="flex gap-4">
            <button
              onClick={stopCamera}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={capturePhoto}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              <Camera className="w-5 h-5" />
              Capture
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <button
      onClick={startCamera}
      className="btn-primary w-full flex items-center justify-center gap-2"
    >
      <Camera className="w-5 h-5" />
      Take Photo
    </button>
  )
}

