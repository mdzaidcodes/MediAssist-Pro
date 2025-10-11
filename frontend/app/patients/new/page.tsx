'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Save, UserPlus, Mic, Loader } from 'lucide-react'
import Link from 'next/link'
import { usePatientStore } from '@/store/patientStore'
import { showSuccess, showError, showWarning, showLoading } from '@/utils/swal'
import Swal from 'sweetalert2'
import axios from 'axios'
import Navbar from '@/components/Navbar'

export default function NewPatient() {
  const router = useRouter()
  const { createPatient } = usePatientStore()
  const [loading, setLoading] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
    blood_type: '',
    phone: '',
    email: '',
    address: '',
    allergies: '',
    chronic_conditions: '',
  })

  // Handle voice recording and extraction
  const toggleRecording = async () => {
    if (isRecording) {
      // Stop recording
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop()
      }
    } else {
      // Start recording
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        const mediaRecorder = new MediaRecorder(stream)
        mediaRecorderRef.current = mediaRecorder
        chunksRef.current = []

        mediaRecorder.ondataavailable = (e: any) => {
          if (e.data.size > 0) {
            if (chunksRef.current) {
              chunksRef.current.push(e.data)
            }
          }
        }

        mediaRecorder.onstop = async () => {
          stream.getTracks().forEach(track => track.stop())
          const audioBlob = new Blob(chunksRef.current || [], { type: 'audio/webm' })
          await processVoiceInput(audioBlob)
        }

        mediaRecorder.start()
        setIsRecording(true)
        chunksRef.current = []
      } catch (error) {
        showError('Unable to access microphone. Please check permissions.')
      }
    }
  }

  const processVoiceInput = async (audioBlob: Blob) => {
    setIsRecording(false)
    setIsProcessing(true)
    
    showLoading('AI is transcribing and extracting patient information...')

    try {
      const formDataUpload = new FormData()
      formDataUpload.append('audio_file', audioBlob, 'patient_info.webm')

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/patient-voice/extract-patient-info`,
        formDataUpload,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 120000
        }
      )

      const { patient_data } = response.data

      // Merge with existing form data - only update if new value exists and current field is empty
      setFormData(prev => ({
        first_name: patient_data.first_name || prev.first_name,
        last_name: patient_data.last_name || prev.last_name,
        age: patient_data.age ? patient_data.age.toString() : prev.age,
        gender: patient_data.gender || prev.gender,
        height: patient_data.height ? patient_data.height.toString() : prev.height,
        weight: patient_data.weight ? patient_data.weight.toString() : prev.weight,
        blood_type: patient_data.blood_type || prev.blood_type,
        phone: patient_data.phone || prev.phone,
        email: patient_data.email || prev.email,
        address: patient_data.address || prev.address,
        // For arrays, merge unique values
        allergies: patient_data.allergies?.length > 0 
          ? mergeArrayFields(prev.allergies, patient_data.allergies.join(', '))
          : prev.allergies,
        chronic_conditions: patient_data.chronic_conditions?.length > 0
          ? mergeArrayFields(prev.chronic_conditions, patient_data.chronic_conditions.join(', '))
          : prev.chronic_conditions,
      }))

      Swal.close()
    } catch (error: any) {
      Swal.close()
      showError('Failed to process voice input. Make sure backend and Whisper are running.')
    } finally {
      setIsProcessing(false)
    }
  }

  // Helper function to merge comma-separated values
  const mergeArrayFields = (existing: string, newValues: string): string => {
    const existingItems = existing ? existing.split(',').map(s => s.trim()).filter(Boolean) : []
    const newItems = newValues ? newValues.split(',').map(s => s.trim()).filter(Boolean) : []
    
    // Merge and remove duplicates (case-insensitive)
    const merged = [...existingItems]
    newItems.forEach(item => {
      if (!merged.some(existing => existing.toLowerCase() === item.toLowerCase())) {
        merged.push(item)
      }
    })
    
    return merged.join(', ')
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.first_name || !formData.last_name || !formData.age) {
      showWarning('Please fill in required fields: First Name, Last Name, and Age')
      return
    }

    setLoading(true)
    
    const patientData = {
      first_name: formData.first_name,
      last_name: formData.last_name,
      age: parseInt(formData.age),
      gender: formData.gender || undefined,
      height: formData.height ? parseFloat(formData.height) : undefined,
      weight: formData.weight ? parseFloat(formData.weight) : undefined,
      blood_type: formData.blood_type || undefined,
      phone: formData.phone || undefined,
      email: formData.email || undefined,
      address: formData.address || undefined,
      allergies: formData.allergies ? formData.allergies.split(',').map(a => a.trim()) : [],
      chronic_conditions: formData.chronic_conditions ? formData.chronic_conditions.split(',').map(c => c.trim()) : [],
    }

    const patient = await createPatient(patientData)
    setLoading(false)
    
    if (patient) {
      // Check if there's a return action stored (from landing page quick actions)
      const returnAction = sessionStorage.getItem('returnAction')
      
      if (returnAction === 'consultation') {
        sessionStorage.removeItem('returnAction')
        router.push(`/patients/${patient.id}`)
      } else if (returnAction === 'documents') {
        sessionStorage.removeItem('returnAction')
        router.push(`/patients/${patient.id}?tab=documents`)
      } else {
        // Default behavior - go to patient detail page
        router.push(`/patients/${patient.id}`)
      }
    }
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen p-6 relative">
        {/* Floating Voice Input Button */}
        <motion.button
        type="button"
        onClick={toggleRecording}
        disabled={isProcessing}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        animate={isRecording ? {
          scale: [1, 1.1, 1],
          boxShadow: [
            "0 0 0 0 rgba(239, 68, 68, 0.7)",
            "0 0 0 15px rgba(239, 68, 68, 0)",
            "0 0 0 0 rgba(239, 68, 68, 0)"
          ]
        } : {}}
        transition={{ duration: 1.5, repeat: isRecording ? Infinity : 0 }}
        className={`fixed bottom-8 right-8 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center z-50 ${
          isProcessing ? 'bg-gray-400 cursor-not-allowed' :
          isRecording ? 'bg-red-500 hover:bg-red-600' : 
          'bg-gradient-to-br from-primary-500 to-emerald-600 hover:from-primary-600 hover:to-emerald-700'
        }`}
        title={isRecording ? 'Click to stop recording' : 'Click to start voice input'}
      >
        {isProcessing ? (
          <Loader className="w-8 h-8 text-white animate-spin" />
        ) : (
          <Mic className="w-8 h-8 text-white" />
        )}
      </motion.button>

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link href="/">
            <button className="flex items-center gap-2 text-primary-700 hover:text-primary-900 mb-4">
              <ArrowLeft className="w-5 h-5" />
              Back to Dashboard
            </button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="p-3 bg-primary-100 rounded-xl">
              <UserPlus className="w-8 h-8 text-primary-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-primary-900">New Patient</h1>
              <p className="text-primary-600">Register a new patient in the system</p>
            </div>
          </div>
        </motion.div>


        {/* Form */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handleSubmit}
          className="glass-card rounded-xl p-8"
        >
          <h2 className="text-xl font-bold text-primary-900 mb-6">Patient Information</h2>
          
          {/* Basic Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                First Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="first_name"
                value={formData.first_name}
                onChange={handleChange}
                required
                className="input-primary"
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Last Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="last_name"
                value={formData.last_name}
                onChange={handleChange}
                required
                className="input-primary"
                placeholder="Doe"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Age <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="age"
                value={formData.age}
                onChange={handleChange}
                required
                min="0"
                max="150"
                className="input-primary"
                placeholder="30"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Gender
              </label>
              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className="input-primary"
              >
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Blood Type
              </label>
              <select
                name="blood_type"
                value={formData.blood_type}
                onChange={handleChange}
                className="input-primary"
              >
                <option value="">Select</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
            </div>
          </div>

          {/* Physical Measurements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Height (cm)
              </label>
              <input
                type="number"
                name="height"
                value={formData.height}
                onChange={handleChange}
                step="0.1"
                className="input-primary"
                placeholder="170"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Weight (kg)
              </label>
              <input
                type="number"
                name="weight"
                value={formData.weight}
                onChange={handleChange}
                step="0.1"
                className="input-primary"
                placeholder="70"
              />
            </div>
          </div>

          {/* Contact Information */}
          <h3 className="text-lg font-bold text-primary-900 mb-4 mt-8">Contact Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Phone
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="input-primary"
                placeholder="+1 234 567 8900"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="input-primary"
                placeholder="john.doe@example.com"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-semibold text-primary-900 mb-2">
              Address
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={3}
              className="input-primary"
              placeholder="123 Main St, City, Country"
            />
          </div>

          {/* Medical History */}
          <h3 className="text-lg font-bold text-primary-900 mb-4 mt-8">Medical History</h3>
          <div className="grid grid-cols-1 gap-6 mb-6">
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Allergies <span className="text-sm text-primary-600 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                name="allergies"
                value={formData.allergies}
                onChange={handleChange}
                className="input-primary"
                placeholder="Penicillin, Peanuts, Latex"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-primary-900 mb-2">
                Chronic Conditions <span className="text-sm text-primary-600 font-normal">(comma-separated)</span>
              </label>
              <input
                type="text"
                name="chronic_conditions"
                value={formData.chronic_conditions}
                onChange={handleChange}
                className="input-primary"
                placeholder="Diabetes, Hypertension"
              />
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 mt-8">
            <Link href="/" className="flex-1">
              <button
                type="button"
                className="w-full btn-secondary"
              >
                Cancel
              </button>
            </Link>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="flex-1 btn-primary flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  Creating...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  Create Patient
                </>
              )}
            </motion.button>
          </div>
        </motion.form>
      </div>
      </div>
    </>
  )
}

