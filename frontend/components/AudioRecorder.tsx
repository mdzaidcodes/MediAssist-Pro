'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { Mic, Square, Loader } from 'lucide-react'
import axios from 'axios'
import { showSuccess, showError } from '@/utils/swal'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface AudioRecorderProps {
  onTranscriptionComplete: (transcript: string) => void
}

export default function AudioRecorder({ onTranscriptionComplete }: AudioRecorderProps) {
  const [isRecording, setIsRecording] = useState(false)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' })
        stream.getTracks().forEach(track => track.stop())
        await transcribeAudio(audioBlob)
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
      
      showSuccess('Recording started!', 'Recording')
    } catch (error) {
      console.error('Error accessing microphone:', error)
      showError('Unable to access microphone. Please check permissions.')
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      
      showSuccess('Recording stopped. Transcribing...', 'Processing')
    }
  }

  const transcribeAudio = async (audioBlob: Blob) => {
    setIsTranscribing(true)
    
    try {
      const formData = new FormData()
      formData.append('audio_file', audioBlob, 'recording.webm')

      const response = await axios.post(
        `${API_BASE_URL}/api/transcription/transcribe`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          },
          timeout: 120000 // 2 minute timeout
        }
      )

      const transcript = response.data.transcript
      
      if (transcript && transcript.trim()) {
        onTranscriptionComplete(transcript)
        showSuccess('Transcription complete!', 'Success')
      } else {
        showError('No speech detected in recording')
      }
    } catch (error: any) {
      console.error('Transcription error:', error)
      if (error.response?.status === 400) {
        showError('Invalid audio format')
      } else if (error.code === 'ECONNABORTED') {
        showError('Transcription timeout - recording too long')
      } else {
        showError('Transcription failed. Make sure backend and Whisper are running.')
      }
    } finally {
      setIsTranscribing(false)
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  return (
    <div className="text-center">
      <div className="mb-6">
        <motion.div
          animate={isRecording ? {
            scale: [1, 1.1, 1],
            boxShadow: [
              "0 0 0 0 rgba(239, 68, 68, 0.4)",
              "0 0 0 20px rgba(239, 68, 68, 0)",
              "0 0 0 0 rgba(239, 68, 68, 0)"
            ]
          } : {}}
          transition={{ duration: 1.5, repeat: isRecording ? Infinity : 0 }}
          className={`inline-flex items-center justify-center w-32 h-32 rounded-full ${
            isRecording ? 'bg-red-500' : 
            isTranscribing ? 'bg-primary-400' :
            'bg-gradient-to-br from-primary-400 to-primary-600'
          }`}
        >
          {isTranscribing ? (
            <Loader className="w-16 h-16 text-white animate-spin" />
          ) : isRecording ? (
            <Square className="w-16 h-16 text-white" />
          ) : (
            <Mic className="w-16 h-16 text-white" />
          )}
        </motion.div>
      </div>

      <h2 className="text-2xl font-bold text-primary-900 mb-2">
        {isTranscribing ? 'Transcribing Audio...' :
         isRecording ? 'Recording in Progress' : 
         'Ready to Record'}
      </h2>
      
      {isRecording && (
        <div className="text-3xl font-mono text-red-600 mb-4">
          {formatTime(recordingTime)}
        </div>
      )}
      
      <p className="text-primary-600 mb-6">
        {isTranscribing ? 'Using Whisper AI to transcribe your recording...' :
         isRecording ? 'Speak clearly. Click stop when finished.' :
         'Click to start recording the doctor-patient conversation'}
      </p>

      {!isTranscribing && (
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={isRecording ? stopRecording : startRecording}
          className={`flex items-center gap-2 px-8 py-4 rounded-xl font-semibold shadow-lg mx-auto ${
            isRecording 
              ? 'bg-red-600 hover:bg-red-700 text-white' 
              : 'bg-primary-600 hover:bg-primary-700 text-white'
          }`}
        >
          {isRecording ? (
            <>
              <Square className="w-6 h-6" />
              Stop Recording
            </>
          ) : (
            <>
              <Mic className="w-6 h-6" />
              Start Recording
            </>
          )}
        </motion.button>
      )}

      {isTranscribing && (
        <p className="text-sm text-primary-600 mt-4">
          This may take a minute for longer recordings...
        </p>
      )}
    </div>
  )
}

