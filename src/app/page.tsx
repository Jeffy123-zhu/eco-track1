'use client'

import { useState, useEffect } from 'react'
import Dashboard from '@/components/Dashboard'
import ReceiptScanner from '@/components/ReceiptScanner'
import ChallengeCard from '@/components/ChallengeCard'
import Leaderboard from '@/components/Leaderboard'
import Navbar from '@/components/Navbar'

// localStorage key
const STORAGE_KEY = 'ecotrack_data'

interface UserData {
  totalCarbon: number
  weeklyData: number[]
  monthlyTrend: number[]
  categoryBreakdown: Record<string, number>
  challenges: ChallengeData[]
  scanHistory: ScanEntry[]
}

interface ChallengeData {
  id: string
  title: string
  description: string
  progress: number
  total: number
  carbonSaved: number
  difficulty: 'easy' | 'medium' | 'hard'
  participants: number
}

interface ScanEntry {
  id: string
  date: string
  totalCarbon: number
  items: Array<{ name: string; carbonKg: number; category: string }>
}

const DEFAULT_DATA: UserData = {
  totalCarbon: 127.5,
  weeklyData: [12.3, 18.1, 8.9, 14.2, 11.8, 9.5, 13.7],
  monthlyTrend: [165, 158, 142, 138, 131, 127.5],
  categoryBreakdown: {
    'Food': 52,
    'Transport': 35,
    'Shopping': 18,
    'Utilities': 15,
    'Other': 7.5,
  },
  challenges: [
    {
      id: '1',
      title: 'Meatless Week',
      description: 'Go vegetarian for 7 days straight',
      progress: 5,
      total: 7,
      carbonSaved: 10.8,
      difficulty: 'medium',
      participants: 1247,
    },
    {
      id: '2',
      title: 'Public Transport Hero',
      description: 'Use public transport instead of car for 10 trips',
      progress: 7,
      total: 10,
      carbonSaved: 8.4,
      difficulty: 'easy',
      participants: 892,
    },
    {
      id: '3',
      title: 'Zero Waste Weekend',
      description: 'Produce no landfill waste for an entire weekend',
      progress: 0,
      total: 2,
      carbonSaved: 0,
      difficulty: 'hard',
      participants: 456,
    },
    {
      id: '4',
      title: 'Local Food Month',
      description: 'Buy only locally sourced food for 30 days',
      progress: 12,
      total: 30,
      carbonSaved: 5.2,
      difficulty: 'hard',
      participants: 324,
    },
  ],
  scanHistory: [],
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scan' | 'challenges' | 'leaderboard'>('dashboard')
  const [userData, setUserData] = useState<UserData>(DEFAULT_DATA)
  const [toast, setToast] = useState<string | null>(null)

  // load data from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        setUserData(JSON.parse(saved))
      } catch (e) {
        console.error('Failed to load saved data')
      }
    }
  }, [])

  // save data to localStorage when it changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userData))
  }, [userData])

  // show toast notification
  const showToast = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 3000)
  }

  // handle challenge progress
  const handleChallengeProgress = (challengeId: string) => {
    setUserData(prev => {
      const challenges = prev.challenges.map(c => {
        if (c.id === challengeId && c.progress < c.total) {
          const newProgress = c.progress + 1
          const carbonPerDay = c.id === '1' ? 2.16 : c.id === '2' ? 1.2 : c.id === '3' ? 1.5 : 0.43
          return {
            ...c,
            progress: newProgress,
            carbonSaved: Math.round((c.carbonSaved + carbonPerDay) * 10) / 10,
          }
        }
        return c
      })
      return { ...prev, challenges }
    })
    showToast('Progress logged! Keep going!')
  }

  // handle starting a challenge
  const handleStartChallenge = (challengeId: string) => {
    showToast('Challenge started! Good luck!')
  }

  // handle scan result
  const handleScanComplete = (result: { items: Array<{ name: string; carbonKg: number; category: string }>; totalCarbon: number }) => {
    const newEntry: ScanEntry = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      totalCarbon: result.totalCarbon,
      items: result.items,
    }

    setUserData(prev => {
      // update weekly data (add to today)
      const newWeeklyData = [...prev.weeklyData]
      newWeeklyData[newWeeklyData.length - 1] += result.totalCarbon

      // update category breakdown
      const newCategoryBreakdown = { ...prev.categoryBreakdown }
      result.items.forEach(item => {
        const cat = item.category.includes('Food') ? 'Food' : 
                    item.category.includes('Transport') ? 'Transport' :
                    item.category.includes('Shopping') ? 'Shopping' :
                    item.category.includes('Utilities') ? 'Utilities' : 'Other'
        newCategoryBreakdown[cat] = (newCategoryBreakdown[cat] || 0) + item.carbonKg
      })

      return {
        ...prev,
        totalCarbon: Math.round((prev.totalCarbon + result.totalCarbon) * 10) / 10,
        weeklyData: newWeeklyData,
        categoryBreakdown: newCategoryBreakdown,
        scanHistory: [newEntry, ...prev.scanHistory].slice(0, 50),
      }
    })

    showToast(`Added ${result.totalCarbon.toFixed(1)} kg CO2 to your tracker!`)
  }

  // calculate total carbon saved from challenges
  const totalCarbonSaved = userData.challenges.reduce((sum, c) => sum + c.carbonSaved, 0)

  return (
    <main className="min-h-screen bg-gray-50">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      
      {/* Toast notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-gray-800 text-white px-6 py-3 rounded-lg shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'dashboard' && (
          <Dashboard 
            userData={{
              totalCarbon: userData.totalCarbon,
              weeklyData: userData.weeklyData,
              globalAvg: 150,
              monthlyTrend: userData.monthlyTrend,
              categoryBreakdown: userData.categoryBreakdown,
            }} 
          />
        )}
        
        {activeTab === 'scan' && (
          <ReceiptScanner onScanComplete={handleScanComplete} />
        )}
        
        {activeTab === 'challenges' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-semibold text-gray-800">Challenges</h2>
                <p className="text-gray-500 mt-1">Complete challenges to reduce your footprint</p>
              </div>
              <div className="flex items-center gap-2 bg-eco-100 text-eco-700 px-4 py-2 rounded-lg">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="font-medium">{totalCarbonSaved.toFixed(1)} kg saved</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userData.challenges.map((challenge) => (
                <ChallengeCard 
                  key={challenge.id} 
                  {...challenge}
                  onLogProgress={() => handleChallengeProgress(challenge.id)}
                  onStart={() => handleStartChallenge(challenge.id)}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <Leaderboard userCarbonSaved={totalCarbonSaved} />
        )}
      </div>
    </main>
  )
}
