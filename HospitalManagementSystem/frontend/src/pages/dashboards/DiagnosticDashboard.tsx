import React, { useState } from 'react'
import { api } from '@/api/client'

const DiagnosticDashboard: React.FC = () => {
  const [patientId, setPatientId] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [analysis, setAnalysis] = useState<{ summary: string; alerts: string[] } | null>(null)

  const upload = async () => {
    await api.post('/diagnostic/reports', { patientId, title, content })
    alert('Report uploaded')
  }

  const analyze = async () => {
    const res = await api.post('/ai/report-analyze', { content })
    setAnalysis(res.data)
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded shadow p-3 space-y-2">
        <h2 className="text-lg font-semibold">Upload Report</h2>
        <input className="border p-2 rounded w-full" placeholder="Patient ID" value={patientId} onChange={e => setPatientId(e.target.value)} />
        <input className="border p-2 rounded w-full" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
        <textarea className="border p-2 rounded w-full h-40" placeholder="Content" value={content} onChange={e => setContent(e.target.value)} />
        <div className="flex gap-2">
          <button onClick={upload} className="px-3 py-2 bg-indigo-600 text-white rounded">Save</button>
          <button onClick={analyze} className="px-3 py-2 bg-gray-900 text-white rounded">Analyze</button>
        </div>
      </div>

      {analysis && (
        <div className="bg-white rounded shadow p-3">
          <h3 className="font-semibold mb-2">AI Analysis</h3>
          <p className="text-sm mb-2">{analysis.summary}</p>
          <div className="text-xs text-gray-600">Alerts: {analysis.alerts.join(', ') || 'None'}</div>
        </div>
      )}
    </div>
  )
}

export default DiagnosticDashboard 