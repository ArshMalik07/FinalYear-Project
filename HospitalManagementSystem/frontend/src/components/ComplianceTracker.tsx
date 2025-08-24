import React, { useState, useEffect } from 'react'
import { api } from '@/api/client'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'

interface ControlledMedicine {
  id: string
  name: string
  sku: string
  quantity: number
  is_controlled: boolean
  schedule_type: string
  recent_dispensing: number
  batch_number: string
  expiry: string
}

interface DispensingHistory {
  medicine_name: string
  quantity: number
  date: string
  is_controlled: boolean
  schedule_type: string
}

const ComplianceTracker: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)
  const [controlledMedicines, setControlledMedicines] = useState<ControlledMedicine[]>([])
  const [dispensingHistory, setDispensingHistory] = useState<DispensingHistory[]>([])
  const [patientId, setPatientId] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('controlled')
  // Patient Picker
  const [patientQuery, setPatientQuery] = useState('')
  const [patientResults, setPatientResults] = useState<Array<{id:string; fullName?:string; email?:string}>>([])

  useEffect(() => {
    loadControlledSubstances()
    // Auto-fill for logged-in patients
    if (user && user.role === 'patient') {
      setPatientId(user.id)
    }
  }, [])

  const loadControlledSubstances = async () => {
    setLoading(true)
    try {
      const response = await api.get('/store/compliance/controlled-substances')
      setControlledMedicines(response.data)
    } catch (error) {
      console.error('Error loading controlled substances:', error)
    } finally {
      setLoading(false)
    }
  }

  // Patient search (Picker) for staff roles
  const searchPatients = async (q: string) => {
    setPatientQuery(q)
    if (!q || q.length < 2) { setPatientResults([]); return }
    const res = await api.get('/diagnostic/patients/search', { params: { q } })
    setPatientResults(res.data)
  }
  const choosePatient = (id: string) => {
    setPatientId(id)
    setPatientResults([])
    setPatientQuery('')
  }

  const loadPatientDispensingHistory = async () => {
    if (!patientId) {
      alert('Please enter a patient ID')
      return
    }

    setLoading(true)
    try {
      const response = await api.get(`/store/compliance/patient-dispensing-history?patient_id=${patientId}`)
      setDispensingHistory(response.data)
    } catch (error) {
      console.error('Error loading patient dispensing history:', error)
    } finally {
      setLoading(false)
    }
  }

  const getScheduleColor = (schedule: string) => {
    switch (schedule.toLowerCase()) {
      case 'schedule h': return 'bg-red-100 text-red-800'
      case 'schedule x': return 'bg-purple-100 text-purple-800'
      case 'narcotic': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getDispensingFrequency = (count: number) => {
    if (count === 0) return 'No recent dispensing'
    if (count <= 2) return 'Low frequency'
    if (count <= 5) return 'Moderate frequency'
    return 'High frequency - Monitor closely'
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading compliance data...</div>
  }

  return (
    <div className="space-y-6">
      {/* Compliance Navigation */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'controlled', name: 'Controlled Substances', icon: '🛡️' },
              { id: 'patient', name: 'Patient History', icon: '👤' },
              { id: 'reports', name: 'Regulatory Reports', icon: '📋' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Controlled Substances Tab */}
      {activeTab === 'controlled' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Controlled Substances Inventory</h2>
            <p className="text-gray-600 mb-4">
              Monitor controlled substances and narcotics with enhanced tracking and compliance requirements.
            </p>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Schedule</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recent Dispensing</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {controlledMedicines.map(medicine => (
                    <tr key={medicine.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{medicine.name}</div>
                        <div className="text-sm text-gray-500">Batch: {medicine.batch_number}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{medicine.sku}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getScheduleColor(medicine.schedule_type)}`}>
                          {medicine.schedule_type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          medicine.quantity === 0 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {medicine.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {medicine.recent_dispensing} times
                        <div className="text-xs text-gray-500 mt-1">
                          {getDispensingFrequency(medicine.recent_dispensing)}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {medicine.quantity === 0 ? (
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                            Out of Stock
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                            Available
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {controlledMedicines.length === 0 && (
              <p className="text-gray-500 text-center py-8">No controlled substances found</p>
            )}
          </div>
        </div>
      )}

      {/* Patient History Tab */}
      {activeTab === 'patient' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Patient Dispensing History</h2>
            <p className="text-gray-600 mb-4">
              Track patient medicine dispensing history to prevent over-dispensing and ensure compliance.
            </p>
            
            <div className="flex flex-col gap-3 mb-6">
              {user?.role === 'patient' ? (
                <div className="flex gap-4 items-center">
                  <input
                    type="text"
                    value={patientId}
                    readOnly
                    className="flex-1 border p-2 rounded bg-gray-100 text-gray-600"
                    aria-label="Patient ID (auto-filled)"
                  />
                  <button
                    onClick={loadPatientDispensingHistory}
                    disabled={loading}
                    className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {loading ? 'Loading...' : 'Search History'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex gap-4 items-center">
                    <input
                      type="text"
                      placeholder="Enter Patient ID"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      className="flex-1 border p-2 rounded"
                      aria-label="Patient ID"
                    />
                    <button
                      onClick={loadPatientDispensingHistory}
                      disabled={loading}
                      className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {loading ? 'Loading...' : 'Search History'}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search patient (name/email/phone)"
                      value={patientQuery}
                      onChange={(e) => searchPatients(e.target.value)}
                      className="w-full border p-2 rounded"
                      aria-label="Search patient"
                    />
                    {patientResults.length > 0 && (
                      <div className="absolute z-10 bg-white border rounded w-full max-h-40 overflow-auto shadow">
                        {patientResults.map(p => (
                          <button
                            type="button"
                            key={p.id}
                            onClick={() => choosePatient(p.id)}
                            className="w-full text-left px-2 py-1 hover:bg-gray-50 text-sm"
                          >
                            {(p.fullName || 'Unnamed')} — {p.email || 'no email'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {dispensingHistory.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-medium text-gray-900">Dispensing History for Patient: {patientId}</h3>
                
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Controlled</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Schedule</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {dispensingHistory.map((item, index) => (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-6 py-4 font-medium text-gray-900">{item.medicine_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{item.quantity}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">
                            {new Date(item.date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            {item.is_controlled ? (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                Yes
                              </span>
                            ) : (
                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                No
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {item.schedule_type ? (
                              <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getScheduleColor(item.schedule_type)}`}>
                                {item.schedule_type}
                              </span>
                            ) : (
                              <span className="text-sm text-gray-500">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Regulatory Reports Tab */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Regulatory Reports</h2>
            <p className="text-gray-600 mb-4">
              Generate compliance reports for regulatory authorities and audit purposes.
            </p>
            
            <div className="grid gap-6">
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-2">📊 Monthly Controlled Substances Report</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Generate monthly report of all controlled substances dispensed, including quantities and patient details.
                </p>
                <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                  Generate Report
                </button>
              </div>
              
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-2">📋 Audit Trail Report</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Complete audit trail of all medicine transactions, stock movements, and dispensing activities.
                </p>
                <button className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700">
                  Generate Report
                </button>
              </div>
              
              <div className="border rounded-lg p-4">
                <h3 className="font-medium text-gray-900 mb-2">🛡️ Compliance Summary</h3>
                <p className="text-sm text-gray-600 mb-3">
                  Summary of compliance status, including controlled substances inventory and dispensing patterns.
                </p>
                <button className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700">
                  Generate Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compliance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-red-100 text-red-600">
              <span className="text-2xl">🛡️</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Controlled Substances</p>
              <p className="text-2xl font-semibold text-gray-900">{controlledMedicines.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
              <span className="text-2xl">⚠️</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">High Frequency Dispensing</p>
              <p className="text-2xl font-semibold text-gray-900">
                {controlledMedicines.filter(m => m.recent_dispensing > 5).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <span className="text-2xl">✅</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Compliance Status</p>
              <p className="text-2xl font-semibold text-gray-900">Good</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ComplianceTracker
