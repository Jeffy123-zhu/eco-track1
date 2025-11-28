'use client'

import { useState, useRef, useCallback } from 'react'

interface ScanResult {
  items: Array<{
    name: string
    carbonKg: number
    category: string
  }>
  totalCarbon: number
  suggestions: string[]
}

interface ReceiptScannerProps {
  onScanComplete?: (result: { items: Array<{ name: string; carbonKg: number; category: string }>; totalCarbon: number }) => void
}

export default function ReceiptScanner({ onScanComplete }: ReceiptScannerProps) {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [result, setResult] = useState<ScanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const processFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, etc.)')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File too large. Please upload an image under 10MB.')
      return
    }

    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    setIsAnalyzing(true)
    setError(null)
    setResult(null)
    setSaved(false)

    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
      })

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64 }),
      })

      if (!response.ok) throw new Error('Analysis failed')
      
      const data = await response.json()
      setResult(data)
    } catch (err) {
      console.error('Analysis failed:', err)
      setError('Failed to analyze receipt. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
  }

  const resetScanner = () => {
    setResult(null)
    setPreviewUrl(null)
    setError(null)
    setSaved(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleSave = () => {
    if (result && onScanComplete) {
      onScanComplete({ items: result.items, totalCarbon: result.totalCarbon })
      setSaved(true)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-gray-800">Scan Receipt</h2>
        <p className="text-gray-500 mt-1">Upload a receipt to calculate its carbon footprint</p>
      </div>

      {!result ? (
        <>
          <div 
            onClick={() => fileInputRef.current?.click()}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`relative border-2 border-dashed rounded-2xl p-8 md:p-12 text-center cursor-pointer transition-all ${
              dragActive ? 'border-eco-400 bg-eco-50 scale-[1.02]' : 'border-gray-200 hover:border-eco-300 hover:bg-gray-50'
            }`}
          >
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
            
            {previewUrl && isAnalyzing ? (
              <div className="space-y-4">
                <img src={previewUrl} alt="Receipt preview" className="max-h-48 mx-auto rounded-lg shadow-md" />
                <div className="flex items-center justify-center gap-3">
                  <div className="animate-spin w-5 h-5 border-2 border-eco-500 border-t-transparent rounded-full"></div>
                  <span className="text-gray-600">Analyzing your receipt...</span>
                </div>
              </div>
            ) : (
              <>
                <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 ${dragActive ? 'bg-eco-100' : 'bg-gray-100'}`}>
                  <svg className={`w-8 h-8 ${dragActive ? 'text-eco-500' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <p className="text-gray-700 font-medium mb-1">{dragActive ? 'Drop your receipt here' : 'Click to upload or drag and drop'}</p>
                <p className="text-sm text-gray-400">PNG, JPG up to 10MB</p>
              </>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 rounded-xl p-4">
              {error}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-eco-500 to-eco-600 rounded-2xl p-6 text-white">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-eco-100 text-sm">Total Carbon Footprint</p>
                <p className="text-4xl font-bold mt-1">{result.totalCarbon.toFixed(1)} kg</p>
                <p className="text-eco-100 text-sm mt-2">CO2 equivalent</p>
              </div>
              <div className="text-right">
                <p className="text-eco-100 text-sm">Equivalent to</p>
                <p className="text-xl font-semibold mt-1">{(result.totalCarbon * 4).toFixed(0)} km</p>
                <p className="text-eco-100 text-sm">driven by car</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="font-semibold text-gray-800">Items Breakdown</h3>
            </div>
            <div className="divide-y divide-gray-100">
              {result.items.map((item, idx) => (
                <div key={idx} className="px-5 py-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-800">{item.name}</p>
                    <p className="text-xs text-gray-400">{item.category}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-800">{item.carbonKg.toFixed(2)} kg</p>
                    <p className="text-xs text-gray-400">{((item.carbonKg / result.totalCarbon) * 100).toFixed(0)}%</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {result.suggestions.length > 0 && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-5">
              <h4 className="font-medium text-amber-800 mb-3">How to reduce your impact</h4>
              <ul className="space-y-2">
                {result.suggestions.map((s, idx) => (
                  <li key={idx} className="text-sm text-amber-700">- {s}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex gap-3">
            <button onClick={resetScanner} className="flex-1 py-3 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50">
              Scan Another
            </button>
            <button 
              onClick={handleSave} 
              disabled={saved}
              className={`flex-1 py-3 rounded-xl text-sm font-medium transition-colors ${
                saved ? 'bg-eco-100 text-eco-700' : 'bg-eco-500 text-white hover:bg-eco-600'
              }`}
            >
              {saved ? 'Saved!' : 'Save to History'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
