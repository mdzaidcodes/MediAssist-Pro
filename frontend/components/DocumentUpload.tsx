'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Upload, Loader, FileText, X, Eye } from 'lucide-react'
import axios from 'axios'
import { showSuccess, showError } from '@/utils/swal'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

interface DocumentUploadProps {
  patientId: number
  conversationId: number | null
  onUploadComplete?: () => void
}

export default function DocumentUpload({ patientId, conversationId, onUploadComplete }: DocumentUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<any>(null)
  const [analysis, setAnalysis] = useState<any>(null)
  const [fileType, setFileType] = useState('general')

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploading(true)

    const formData = new FormData()
    formData.append('file', file)
    formData.append('patient_id', patientId.toString())
    if (conversationId) {
      formData.append('conversation_id', conversationId.toString())
    }
    formData.append('file_type', fileType)

    try {
      const response = await axios.post(`${API_BASE_URL}/api/documents/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      setUploadedFile(response.data)
      showSuccess('Document uploaded successfully!', 'Upload Complete')

      // Call the callback to refresh the documents list
      if (onUploadComplete) {
        onUploadComplete()
      }

      // Auto-analyze
      analyzeDocument(response.data.id)
    } catch (error) {
      console.error('Error uploading document:', error)
      showError('Failed to upload document')
    } finally {
      setUploading(false)
    }
  }

  const analyzeDocument = async (documentId: number) => {
    setAnalyzing(true)

    try {
      const response = await axios.post(`${API_BASE_URL}/api/documents/analyze/${documentId}`)
      setAnalysis(response.data.analysis)
      showSuccess('Document analyzed successfully!', 'Analysis Complete')
    } catch (error) {
      console.error('Error analyzing document:', error)
      showError('Failed to analyze document')
    } finally {
      setAnalyzing(false)
    }
  }

  const clearDocument = () => {
    setUploadedFile(null)
    setAnalysis(null)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card rounded-xl p-6"
    >
      <div className="flex items-center gap-3 mb-4">
        <Upload className="w-6 h-6 text-primary-600" />
        <h2 className="text-xl font-bold text-primary-900">Medical Documents</h2>
      </div>

      <p className="text-primary-600 mb-4">
        Upload lab reports, X-rays, or other medical documents for AI analysis
      </p>

      {!uploadedFile ? (
        <div>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-primary-900 mb-2">
              Document Type
            </label>
            <select
              value={fileType}
              onChange={(e) => setFileType(e.target.value)}
              className="input-primary"
            >
              <option value="general">General</option>
              <option value="lab_report">Lab Report</option>
              <option value="xray">X-Ray</option>
              <option value="mri">MRI</option>
              <option value="ct_scan">CT Scan</option>
              <option value="prescription">Prescription</option>
              <option value="other">Other</option>
            </select>
          </div>

          <label className="block">
            <div className="border-2 border-dashed border-primary-300 rounded-xl p-8 text-center hover:border-primary-500 hover:bg-primary-50/50 transition-all cursor-pointer">
              {uploading ? (
                <div className="flex flex-col items-center gap-3">
                  <Loader className="w-12 h-12 text-primary-600 animate-spin" />
                  <p className="text-primary-700 font-medium">Uploading...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <Upload className="w-12 h-12 text-primary-600" />
                  <div>
                    <p className="text-primary-900 font-semibold mb-1">
                      Click to upload or drag and drop
                    </p>
                    <p className="text-sm text-primary-600">
                      PDF, PNG, JPG up to 10MB
                    </p>
                  </div>
                </div>
              )}
            </div>
            <input
              type="file"
              onChange={handleFileUpload}
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
              disabled={uploading}
            />
          </label>
        </div>
      ) : (
        <div>
          <div className="card p-4 mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-8 h-8 text-primary-600" />
                <div>
                  <h3 className="font-semibold text-primary-900">{uploadedFile.filename}</h3>
                  <p className="text-sm text-primary-600">{uploadedFile.file_type}</p>
                </div>
              </div>
              <button
                onClick={clearDocument}
                className="p-2 hover:bg-red-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-red-600" />
              </button>
            </div>
          </div>

          {analyzing ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto mb-3" />
                <p className="text-primary-700 font-medium">Analyzing document...</p>
              </div>
            </div>
          ) : analysis && (
            <div className="bg-primary-50 rounded-xl p-4">
              <h3 className="font-bold text-primary-900 mb-3 flex items-center gap-2">
                <Eye className="w-5 h-5" />
                AI Analysis
              </h3>
              
              <div className="space-y-3 text-sm">
                <div>
                  <h4 className="font-semibold text-primary-900 mb-1">Summary:</h4>
                  <p className="text-primary-700">{analysis.summary}</p>
                </div>

                {analysis.findings && analysis.findings.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-primary-900 mb-1">Findings:</h4>
                    <ul className="list-disc list-inside text-primary-700">
                      {analysis.findings.map((finding: string, index: number) => (
                        <li key={index}>{finding}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.abnormalities && analysis.abnormalities.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-red-900 mb-1">Abnormalities:</h4>
                    <ul className="list-disc list-inside text-red-700">
                      {analysis.abnormalities.map((abnormality: string, index: number) => (
                        <li key={index}>{abnormality}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {analysis.recommendations && analysis.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-primary-900 mb-1">Recommendations:</h4>
                    <ul className="list-disc list-inside text-primary-700">
                      {analysis.recommendations.map((rec: string, index: number) => (
                        <li key={index}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

