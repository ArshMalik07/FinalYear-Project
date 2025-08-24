import React, { useEffect, useMemo, useState } from 'react'
import { api } from '@/api/client'

type Appointment = {
  id: string
  doctorId: string
  scheduleAt: string
  status: string
  notes?: string
}

type Doctor = {
  id: string
  fullName: string
  email: string
  profile?: { specialization?: string }
}

type Prescription = { id: string; doctorId?: string; diagnosis?: string; createdAt?: string }

type HealthLog = { id: string; createdAt: string; bp?: string; sugar?: number; heartRate?: number; notes?: string }

type TimelineItem = { id: string; type: 'prescription' | 'report'; title?: string; createdAt?: string }

type Profile = {
  name?: string
  age?: number
  gender?: string
  address?: string
  contact?: string
  emergencyContact?: string
  insurance?: Record<string, unknown>
}

const TabButton: React.FC<{ label: string; active: boolean; onClick: () => void }> = ({ label, active, onClick }) => (
  <button onClick={onClick} className={`px-3 py-2 rounded border text-sm ${active ? 'bg-gray-900 text-white' : 'bg-white hover:bg-gray-50'}`}>{label}</button>
)

const SectionCard: React.FC<{ title: string; children: React.ReactNode; actions?: React.ReactNode }> = ({ title, children, actions }) => (
  <div className="bg-white rounded shadow">
    <div className="flex items-center justify-between border-b px-4 py-3">
      <h3 className="font-semibold">{title}</h3>
      {actions}
    </div>
    <div className="p-4">{children}</div>
  </div>
)

type LineChartProps = { width?: number; height?: number; data: number[]; color?: string }
const LineChart: React.FC<LineChartProps> = ({ width = 400, height = 120, data, color = '#4f46e5' }) => {
  if (!data || data.length === 0) {
    return <div className="text-sm text-gray-500">No data</div>
  }
  const maxVal = Math.max(...data)
  const minVal = Math.min(...data)
  const pad = 8
  const innerW = width - pad * 2
  const innerH = height - pad * 2
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW
  const scaleY = (v: number) => {
    if (maxVal === minVal) return innerH / 2
    return innerH - ((v - minVal) / (maxVal - minVal)) * innerH
  }
  const points = data.map((v, i) => [pad + i * stepX, pad + scaleY(v)])
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]},${p[1]}`).join(' ')
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="line chart">
      <rect x={0} y={0} width={width} height={height} fill="#fff" rx={8} />
      <path d={d} fill="none" stroke={color} strokeWidth={2} />
      {points.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r={2.5} fill={color} />
      ))}
    </svg>
  )
}

const PatientDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'appointments' | 'doctors' | 'prescriptions' | 'ai' | 'health' | 'timeline'>('profile')

  // Profile state
  const [profile, setProfile] = useState<Profile>({})
  const [savingProfile, setSavingProfile] = useState(false)

  // Appointments
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [newAppt, setNewAppt] = useState<{ doctorId: string; scheduleAt: string; notes?: string }>({ doctorId: '', scheduleAt: '' })
  const [availDate, setAvailDate] = useState<string>('')
  const [availSlots, setAvailSlots] = useState<Array<{ date: string; time: string }>>([])
  const [apptLoading, setApptLoading] = useState(false)

  // Doctors
  const [doctors, setDoctors] = useState<Doctor[]>([])

  // Prescriptions
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])

  // AI
  const [symptoms, setSymptoms] = useState('fever, cough')
  const [predictions, setPredictions] = useState<Array<{ disease: string; probability: number }>>([])

  // Health logs
  const [healthLogs, setHealthLogs] = useState<HealthLog[]>([])
  const [newLog, setNewLog] = useState<{ bp?: string; sugar?: string; heartRate?: string; notes?: string }>({})

  // Timeline
  const [timeline, setTimeline] = useState<TimelineItem[]>([])

  // Load initial data
  useEffect(() => {
    api.get('/patient/me').then(r => setProfile(r.data.profile || {})).catch(() => setProfile({}))
    api.get('/patient/appointments').then(r => setAppointments(r.data)).catch(() => setAppointments([]))
    api.get('/patient/prescriptions').then(r => setPrescriptions(r.data)).catch(() => setPrescriptions([]))
    api.get('/patient/health-logs').then(r => setHealthLogs(r.data)).catch(() => setHealthLogs([]))
    api.get('/patient/timeline').then(r => setTimeline(r.data)).catch(() => setTimeline([]))
  }, [])

  const refreshAppointments = async () => {
    const r = await api.get('/patient/appointments')
    setAppointments(r.data)
  }

  const refreshDoctors = async () => {
    const r = await api.get('/patient/doctors')
    setDoctors(r.data)
  }

  const loadAvailability = async () => {
    if (!newAppt.doctorId || !availDate) {
      setAvailSlots([])
      alert('Please select a Doctor (ID) and a Date first.')
      return
    }
    try {
      const resp = await api.get(`/patient/availability/${newAppt.doctorId}`, { params: { from: availDate, to: availDate } })
      const items: Array<{ date: string; slots: string[] }> = resp.data
      const merged: Array<{ date: string; time: string }> = []
      items.forEach(it => {
        ;(it.slots || []).forEach(s => merged.push({ date: it.date, time: s }))
      })
      setAvailSlots(merged)
      if (merged.length === 0) {
        alert('No slots available for the selected date.')
      }
    } catch (err: any) {
      console.error('Failed to load availability', err)
      setAvailSlots([])
      alert(err?.response?.data?.message || 'Failed to load availability. Please try again.')
    }
  }

  // Actions
  const saveProfile = async () => {
    setSavingProfile(true)
    try {
      await api.put('/patient/me', { profile })
    } finally {
      setSavingProfile(false)
    }
  }

  const createAppointment = async () => {
    if (!newAppt.doctorId || !newAppt.scheduleAt) {
      alert('Please provide Doctor ID and Schedule time.')
      return
    }
    setApptLoading(true)
    try {
      await api.post('/patient/appointments', newAppt)
      setNewAppt({ doctorId: '', scheduleAt: '' })
      await refreshAppointments()
      alert('Appointment booked successfully.')
    } catch (err: any) {
      console.error('Failed to create appointment', err)
      alert(err?.response?.data?.message || 'Failed to book appointment. Please check inputs and try again.')
    } finally {
      setApptLoading(false)
    }
  }

  const cancelAppointment = async (id: string) => {
    await api.put(`/patient/appointments/${id}/cancel`)
    await refreshAppointments()
  }

  const rescheduleAppointment = async (id: string, when: string) => {
    await api.put(`/patient/appointments/${id}/reschedule`, { scheduleAt: when })
    await refreshAppointments()
  }

  const downloadPrescriptionPdf = async (id: string) => {
    const res = await api.get(`/patient/prescriptions/${id}/pdf`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `prescription_${id}.pdf`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const runChecker = async () => {
    const res = await api.post('/ai/symptom-check', { symptoms: symptoms.split(',').map(s => s.trim()).filter(Boolean) })
    setPredictions(res.data.predictions)
  }

  const addHealthLog = async () => {
    const payload: any = {}
    if (newLog.bp) payload.bp = newLog.bp
    if (newLog.sugar) payload.sugar = Number(newLog.sugar)
    if (newLog.heartRate) payload.heartRate = Number(newLog.heartRate)
    if (newLog.notes) payload.notes = newLog.notes
    await api.post('/patient/health-logs', payload)
    setNewLog({})
    const r = await api.get('/patient/health-logs')
    setHealthLogs(r.data)
  }

  // Derived
  const apptCounts = useMemo(() => ({
    total: appointments.length,
    upcoming: appointments.filter(a => a.status === 'scheduled').length,
    completed: appointments.filter(a => a.status === 'completed').length,
  }), [appointments])

  return (
    <div className="space-y-6">
      {/* Overview cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded shadow p-3"><div className="text-xs text-gray-500">Appointments</div><div className="text-2xl font-semibold">{apptCounts.total}</div></div>
        <div className="bg-white rounded shadow p-3"><div className="text-xs text-gray-500">Upcoming</div><div className="text-2xl font-semibold">{apptCounts.upcoming}</div></div>
        <div className="bg-white rounded shadow p-3"><div className="text-xs text-gray-500">Prescriptions</div><div className="text-2xl font-semibold">{prescriptions.length}</div></div>
        <div className="bg-white rounded shadow p-3"><div className="text-xs text-gray-500">Health Logs</div><div className="text-2xl font-semibold">{healthLogs.length}</div></div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <TabButton label="Profile" active={activeTab==='profile'} onClick={()=>setActiveTab('profile')} />
        <TabButton label="Appointments" active={activeTab==='appointments'} onClick={()=>{ setActiveTab('appointments'); }} />
        <TabButton label="Doctors" active={activeTab==='doctors'} onClick={()=>{ setActiveTab('doctors'); refreshDoctors() }} />
        <TabButton label="Prescriptions" active={activeTab==='prescriptions'} onClick={()=>setActiveTab('prescriptions')} />
        <TabButton label="AI Checker" active={activeTab==='ai'} onClick={()=>setActiveTab('ai')} />
        <TabButton label="Health Logs" active={activeTab==='health'} onClick={()=>setActiveTab('health')} />
        <TabButton label="Timeline" active={activeTab==='timeline'} onClick={()=>setActiveTab('timeline')} />
      </div>

      {/* Profile */}
      {activeTab === 'profile' && (
        <SectionCard title="Personal Details" actions={<button onClick={saveProfile} className="px-3 py-1.5 rounded bg-indigo-600 text-white text-sm" disabled={savingProfile}>{savingProfile? 'Saving...' : 'Save'}</button>}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input className="border rounded p-2" placeholder="Name" value={profile.name || ''} onChange={e=>setProfile({ ...profile, name: e.target.value })} />
            <input className="border rounded p-2" placeholder="Age" value={(profile.age ?? '').toString()} onChange={e=>setProfile({ ...profile, age: Number(e.target.value||0) })} />
            <input className="border rounded p-2" placeholder="Gender" value={profile.gender || ''} onChange={e=>setProfile({ ...profile, gender: e.target.value })} />
            <input className="border rounded p-2" placeholder="Contact" value={profile.contact || ''} onChange={e=>setProfile({ ...profile, contact: e.target.value })} />
            <input className="border rounded p-2 md:col-span-2" placeholder="Address" value={profile.address || ''} onChange={e=>setProfile({ ...profile, address: e.target.value })} />
            <input className="border rounded p-2 md:col-span-2" placeholder="Emergency Contact" value={profile.emergencyContact || ''} onChange={e=>setProfile({ ...profile, emergencyContact: e.target.value })} />
          </div>
        </SectionCard>
      )}

      {/* Appointments */}
      {activeTab === 'appointments' && (
        <div className="space-y-4">
          <SectionCard title="Book Appointment">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input className="border rounded p-2" placeholder="Doctor ID" value={newAppt.doctorId} onChange={e=>setNewAppt({ ...newAppt, doctorId: e.target.value })} />
              <input className="border rounded p-2" type="datetime-local" value={newAppt.scheduleAt} onChange={e=>setNewAppt({ ...newAppt, scheduleAt: e.target.value })} />
              <button className="px-3 py-2 rounded bg-indigo-600 text-white disabled:opacity-50" disabled={apptLoading || !newAppt.doctorId || !newAppt.scheduleAt} onClick={createAppointment}>{apptLoading? 'Booking...' : 'Book'}</button>
              <input className="border rounded p-2 md:col-span-3" placeholder="Notes (optional)" value={newAppt.notes || ''} onChange={e=>setNewAppt({ ...newAppt, notes: e.target.value })} />
            </div>
            <div className="mt-4 border-t pt-4">
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Check Availability (Date)</label>
                  <input className="border rounded p-2" type="date" value={availDate} onChange={e=>setAvailDate(e.target.value)} />
                </div>
                <button className="px-3 py-2 rounded border disabled:opacity-50" disabled={!newAppt.doctorId || !availDate} onClick={loadAvailability}>Load Slots</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {availSlots.map((s, idx) => (
                  <button key={`${s.date}-${s.time}-${idx}`} className="px-2 py-1.5 rounded bg-gray-100 hover:bg-gray-200 text-sm" onClick={()=>{
                    const dt = `${s.date}T${s.time}`
                    setNewAppt(ap => ({ ...ap, scheduleAt: dt }))
                  }}>{s.date} {s.time}
                  </button>
                ))}
                {availSlots.length === 0 && <div className="text-sm text-gray-500">No slots loaded</div>}
              </div>
            </div>
          </SectionCard>
          <SectionCard title="My Appointments">
            <div className="divide-y">
              {appointments.map(a => (
                <div key={a.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{a.status}</div>
                    <div className="text-sm text-gray-600">{new Date(a.scheduleAt).toLocaleString()}</div>
                    <div className="text-xs text-gray-500">Doctor: {a.doctorId}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="px-3 py-1.5 rounded border text-sm" onClick={()=>{
                      const when = prompt('Reschedule to (YYYY-MM-DDTHH:mm)')
                      if (when) rescheduleAppointment(a.id, when)
                    }}>Reschedule</button>
                    <button className="px-3 py-1.5 rounded bg-red-600 text-white text-sm" onClick={()=>cancelAppointment(a.id)}>Cancel</button>
                  </div>
                </div>
              ))}
              {appointments.length === 0 && <div className="p-3 text-sm text-gray-500">No appointments</div>}
            </div>
          </SectionCard>
        </div>
      )}

      {/* Doctors */}
      {activeTab === 'doctors' && (
        <SectionCard title="Doctors" actions={<button onClick={refreshDoctors} className="px-3 py-1.5 rounded bg-gray-900 text-white text-sm">Refresh</button>}>
          <div className="divide-y">
            {doctors.map(d => (
              <div key={d.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{d.fullName}</div>
                  <div className="text-sm text-gray-600">{d.email}</div>
                  <div className="text-xs text-gray-500">Specialization: {d.profile?.specialization || '—'}</div>
                </div>
                <button className="px-3 py-1.5 rounded bg-indigo-600 text-white text-sm" onClick={()=>{ setActiveTab('appointments'); setNewAppt({ ...newAppt, doctorId: d.id }) }}>Book</button>
              </div>
            ))}
            {doctors.length === 0 && <div className="p-3 text-sm text-gray-500">No doctors found</div>}
          </div>
        </SectionCard>
      )}

      {/* Prescriptions */}
      {activeTab === 'prescriptions' && (
        <SectionCard title="Prescriptions">
          <div className="divide-y">
            {prescriptions.map(p => (
              <div key={p.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium">{p.diagnosis || 'Diagnosis'}</div>
                  <div className="text-sm text-gray-600">Date: {p.createdAt ? new Date(p.createdAt).toLocaleString() : '—'}</div>
                </div>
                <button className="px-3 py-1.5 rounded border text-sm" onClick={()=>downloadPrescriptionPdf(p.id)}>Download PDF</button>
              </div>
            ))}
            {prescriptions.length === 0 && <div className="p-3 text-sm text-gray-500">No prescriptions</div>}
          </div>
        </SectionCard>
      )}

      {/* AI */}
      {activeTab === 'ai' && (
        <SectionCard title="AI Symptom Checker">
          <div className="space-y-3">
            <input value={symptoms} onChange={(e) => setSymptoms(e.target.value)} className="w-full border rounded p-2" placeholder="comma-separated symptoms" />
            <button onClick={runChecker} className="px-3 py-2 bg-indigo-600 text-white rounded">Analyze</button>
            <ul className="list-disc pl-5 text-sm">
              {predictions.map((p, i) => (
                <li key={i}>
                  <span className="font-medium">{p.disease}</span> — {(p.probability * 100).toFixed(1)}%
                </li>
              ))}
            </ul>
          </div>
        </SectionCard>
      )}

      {/* Health Logs */}
      {activeTab === 'health' && (
        <div className="space-y-4">
          <SectionCard title="Add Health Log">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input className="border rounded p-2" placeholder="BP (e.g., 120/80)" value={newLog.bp || ''} onChange={e=>setNewLog({ ...newLog, bp: e.target.value })} />
              <input className="border rounded p-2" placeholder="Sugar (mg/dL)" value={newLog.sugar || ''} onChange={e=>setNewLog({ ...newLog, sugar: e.target.value })} />
              <input className="border rounded p-2" placeholder="Heart Rate (bpm)" value={newLog.heartRate || ''} onChange={e=>setNewLog({ ...newLog, heartRate: e.target.value })} />
              <button className="px-3 py-2 rounded bg-indigo-600 text-white" onClick={addHealthLog}>Save</button>
              <input className="border rounded p-2 md:col-span-4" placeholder="Notes" value={newLog.notes || ''} onChange={e=>setNewLog({ ...newLog, notes: e.target.value })} />
            </div>
          </SectionCard>
          <SectionCard title="My Health Logs">
            <div className="divide-y">
              {healthLogs.map(l => (
                <div key={l.id} className="py-3 flex items-center justify-between">
                  <div>
                    <div className="font-medium">{new Date(l.createdAt).toLocaleString()}</div>
                    <div className="text-sm text-gray-600">BP: {l.bp || '—'} | Sugar: {l.sugar ?? '—'} | HR: {l.heartRate ?? '—'}</div>
                    {l.notes && <div className="text-xs text-gray-500">{l.notes}</div>}
                  </div>
                </div>
              ))}
              {healthLogs.length === 0 && <div className="p-3 text-sm text-gray-500">No health logs</div>}
            </div>
          </SectionCard>
          <SectionCard title="Trends">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-sm font-medium mb-2">Blood Sugar (mg/dL)</div>
                <LineChart data={healthLogs.map(h => (typeof h.sugar === 'number' ? h.sugar : NaN)).filter(v => !Number.isNaN(v))} />
              </div>
              <div>
                <div className="text-sm font-medium mb-2">Heart Rate (bpm)</div>
                <LineChart color="#16a34a" data={healthLogs.map(h => (typeof h.heartRate === 'number' ? h.heartRate : NaN)).filter(v => !Number.isNaN(v))} />
              </div>
              <div className="md:col-span-2">
                <div className="text-sm font-medium mb-2">Blood Pressure (mmHg)</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Systolic</div>
                    <LineChart color="#dc2626" data={healthLogs.map(h => (h.bp && h.bp.includes('/') ? Number(h.bp.split('/')[0]) : NaN)).filter(v => !Number.isNaN(v))} />
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 mb-1">Diastolic</div>
                    <LineChart color="#2563eb" data={healthLogs.map(h => (h.bp && h.bp.includes('/') ? Number(h.bp.split('/')[1]) : NaN)).filter(v => !Number.isNaN(v))} />
                  </div>
                </div>
              </div>
            </div>
          </SectionCard>
        </div>
      )}

      {/* Timeline */}
      {activeTab === 'timeline' && (
        <SectionCard title="Medical Timeline">
          <div className="space-y-3">
            {timeline.map(item => (
              <div key={item.id} className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${item.type === 'prescription' ? 'bg-indigo-600' : 'bg-emerald-600'}`}></div>
                <div>
                  <div className="text-sm"><span className="uppercase text-xs text-gray-500">{item.type}</span> • {item.title || item.id}</div>
                  <div className="text-xs text-gray-500">{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</div>
                </div>
              </div>
            ))}
            {timeline.length === 0 && <div className="text-sm text-gray-500">No items</div>}
          </div>
        </SectionCard>
      )}
    </div>
  )
}

export default PatientDashboard