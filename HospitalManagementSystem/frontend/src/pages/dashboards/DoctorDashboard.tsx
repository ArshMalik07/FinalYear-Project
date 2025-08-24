import React, { useEffect, useMemo, useState } from 'react'
// Heroicons (Outline) - install package: @heroicons/react
import {
  UserCircleIcon,
  CalendarIcon,
  UsersIcon,
  ClipboardIcon,
  SparklesIcon,
  PlusIcon,
  BellIcon,
} from '@heroicons/react/24/outline'
import { api } from '@/api/client'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'

type Appointment = { id: string; patientId: string; scheduleAt: string; status: string }
type Availability = { id: string; date: string; slots: string[] }
type Patient = { id: string; fullName: string; email: string; profile?: any }

const InfoCard: React.FC<{ title: string; value: React.ReactNode; icon: React.ReactNode }> = ({ title, value, icon }) => (
  <div className="flex items-center gap-3 bg-white p-4 rounded shadow-sm min-w-[120px]">
    <div className="bg-indigo-100 p-2 rounded-full">{icon}</div>
    <div>
      <div className="text-xs text-gray-500">{title}</div>
      <div className="text-xl font-semibold">{value}</div>
    </div>
  </div>
)

const TabButton: React.FC<{ label: string; active: boolean; icon: React.ReactNode; onClick: () => void }> = ({ label, active, icon, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-3 py-2 rounded border text-sm font-medium transition ${
      active
        ? 'bg-gray-900 text-white'
        : 'bg-white hover:bg-gray-200 text-gray-700'
    }`}
  >
    <span className="w-5 h-5">{icon}</span>
    {label}
  </button>
)

const SectionCard: React.FC<{ title: string; children: React.ReactNode; actions?: React.ReactNode }> = ({ title, children, actions }) => (
  <div className="bg-white rounded shadow">
    <div className="flex items-center justify-between border-b px-4 py-3">
      <h3 className="font-semibold flex items-center gap-2">
        {/* Add a sparkles icon for section title visuals */}
        <SparklesIcon className="w-5 h-5 text-indigo-400" /> {title}
      </h3>
      {actions}
    </div>
    <div className="p-4">{children}</div>
  </div>
)

const DoctorDashboard: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)
  const [activeTab, setActiveTab] = useState<'schedule' | 'availability' | 'prescriptions' | 'reports' | 'ai' | 'patients'>('schedule')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [patients, setPatients] = useState<Patient[]>([])
  const [appointmentsLoading, setAppointmentsLoading] = useState(false)
  const [patientsLoading, setPatientsLoading] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<string>('')
  const [diagnosis, setDiagnosis] = useState('')
  const [medicines, setMedicines] = useState<Array<{ name: string; dose?: string; frequency?: string; days?: number }>>([])
  const [availDate, setAvailDate] = useState('')
  const [availSlots, setAvailSlots] = useState<string>('')
  const [myAvailability, setMyAvailability] = useState<Availability[]>([])
  const [availabilityLoading, setAvailabilityLoading] = useState(false)
  const [savingAvailability, setSavingAvailability] = useState(false)
  const [savingPrescription, setSavingPrescription] = useState(false)
  const [updatingApptId, setUpdatingApptId] = useState<string | null>(null)
  const [aiSymptoms, setAiSymptoms] = useState('fever, cough')
  const [aiPredictions, setAiPredictions] = useState<Array<{ disease: string; probability: number }>>([])
  // Patient Picker
  const [patientQuery, setPatientQuery] = useState('')
  const [patientResults, setPatientResults] = useState<Array<{id:string; fullName?:string; email?:string}>>([])
  // Patient quick-view modal
  const [patientModalId, setPatientModalId] = useState<string | null>(null)
  const [patientModalData, setPatientModalData] = useState<Patient | null>(null)
  const [patientModalLoading, setPatientModalLoading] = useState(false)

  const loadAppointments = async () => {
    setAppointmentsLoading(true)
    try {
      const r = await api.get('/doctor/appointments')
      setAppointments(r.data)
    } catch (err: any) {
      console.error('Failed to load appointments', err)
      alert(err?.response?.data?.message || 'Failed to load appointments')
      setAppointments([])
    } finally {
      setAppointmentsLoading(false)
    }
  }
  const loadPatients = async () => {
    setPatientsLoading(true)
    try {
      const r = await api.get('/doctor/patients')
      setPatients(r.data)
    } catch (err: any) {
      console.error('Failed to load patients', err)
      alert(err?.response?.data?.message || 'Failed to load patients')
      setPatients([])
    } finally {
      setPatientsLoading(false)
    }
  }
  const loadAvailability = async () => {
    setAvailabilityLoading(true)
    try {
      const r = await api.get('/doctor/availability')
      setMyAvailability(r.data)
    } catch (err: any) {
      console.error('Failed to load availability', err)
      alert(err?.response?.data?.message || 'Failed to load availability')
      setMyAvailability([])
    } finally {
      setAvailabilityLoading(false)
    }
  }

  useEffect(() => {
    loadAppointments().catch(() => setAppointments([]))
    loadPatients().catch(() => setPatients([]))
  }, [])

  // Patient search (Picker)
  const searchPatients = async (q: string) => {
    setPatientQuery(q)
    if (!q || q.length < 2) { setPatientResults([]); return }
    try {
      const res = await api.get('/diagnostic/patients/search', { params: { q } })
      setPatientResults(res.data)
    } catch (err: any) {
      console.error('Patient search failed', err)
      setPatientResults([])
    }
  }
  const choosePatient = (id: string) => {
    setSelectedPatient(id)
    setPatientResults([])
    setPatientQuery('')
  }

  const savePrescription = async () => {
    if (!selectedPatient || !diagnosis) {
      alert('Select a patient and enter diagnosis')
      return
    }
    setSavingPrescription(true)
    try {
      await api.post('/doctor/prescriptions', { patientId: selectedPatient, diagnosis, medicines })
      setDiagnosis('')
      setMedicines([])
      setSelectedPatient('')
      alert('Prescription saved')
    } catch (err: any) {
      console.error('Failed to save prescription', err)
      alert(err?.response?.data?.message || 'Failed to save prescription')
    } finally {
      setSavingPrescription(false)
    }
  }

  const addMedicineRow = () => setMedicines(prev => [...prev, { name: '' }])
  const updateMedicine = (idx: number, key: string, value: any) => setMedicines(prev => prev.map((m, i) => i === idx ? { ...m, [key]: value } : m))

  const saveAvailability = async () => {
    if (!availDate) { alert('Please choose a date'); return }
    const slots = availSlots.split(',').map(s => s.trim()).filter(Boolean)
    if (slots.length === 0) { alert('Please enter at least one slot (e.g., 09:00,09:30)'); return }
    setSavingAvailability(true)
    try {
      await api.post('/doctor/availability', { date: availDate, slots })
      setAvailSlots('')
      await loadAvailability()
      alert('Availability saved')
    } catch (err: any) {
      console.error('Failed to save availability', err)
      alert(err?.response?.data?.message || 'Failed to save availability')
    } finally {
      setSavingAvailability(false)
    }
  }

  const updateAppointmentStatus = async (id: string, status: 'scheduled' | 'completed' | 'cancelled') => {
    setUpdatingApptId(id)
    try {
      await api.put(`/doctor/appointments/${id}/status`, { status })
      await loadAppointments()
      alert(`Appointment ${status}`)
    } catch (err: any) {
      console.error('Failed to update appointment', err)
      alert(err?.response?.data?.message || 'Failed to update appointment')
    } finally {
      setUpdatingApptId(null)
    }
  }

  const openPatientModal = async (id: string) => {
    setPatientModalId(id)
    setPatientModalData(null)
    setPatientModalLoading(true)
    try {
      const r = await api.get(`/doctor/patient/${id}`)
      setPatientModalData(r.data)
    } catch (err: any) {
      console.error('Failed to fetch patient', err)
      alert(err?.response?.data?.message || 'Failed to fetch patient')
      setPatientModalId(null)
    } finally {
      setPatientModalLoading(false)
    }
  }

  const runAi = async () => {
    const r = await api.post('/ai/symptom-check', { symptoms: aiSymptoms.split(',').map(s => s.trim()).filter(Boolean) })
    setAiPredictions(r.data.predictions)
  }

  const apptCounts = useMemo(() => ({
    total: appointments.length,
    today: appointments.filter(a => new Date(a.scheduleAt).toDateString() === new Date().toDateString()).length,
  }), [appointments])

  // Fake notification count for demo
  const notificationCount = 1 // Should come from API

  return (
    <>
    <div className="min-h-screen bg-gray-50 px-4 py-6 space-y-6">
      {/* Top row: Doctor profile and KPIs */}
      <div className="flex flex-wrap gap-4 items-center">
        {/* Doctor Profile */}
        <div className="bg-white rounded shadow p-4 flex items-center gap-3 min-w-[220px]">
          <UserCircleIcon className="w-14 h-14 text-indigo-400" />
          <div>
            <div className="font-bold text-lg">Dr. John Doe</div>
            <div className="text-gray-500 text-xs">General Physician</div>
            <div className="text-gray-400 text-xs mt-1">john.doe@email.com</div>
          </div>
        </div>
        {/* KPI cards (responsive grid) */}
        <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 min-w-[250px]">
          <InfoCard title="Patients" value={patients.length} icon={<UsersIcon className="w-6 h-6 text-cyan-500" />} />
          <InfoCard title="Appointments" value={apptCounts.total} icon={<CalendarIcon className="w-6 h-6 text-orange-400" />} />
          <InfoCard title="Today" value={apptCounts.today} icon={<ClipboardIcon className="w-6 h-6 text-green-500" />} />
          <InfoCard title="Notifications" value={notificationCount} icon={<BellIcon className="w-6 h-6 text-red-400" />} />
        </div>
        {/* Quick Action */}
        <button onClick={() => setActiveTab('patients')} className="bg-indigo-600 text-white px-4 py-2 rounded flex items-center gap-2">
          <PlusIcon className="w-4 h-4" /> Add Patient
        </button>
      </div>

      {/* Analytics widgets (Add chart or reports, optional) */}
      <div className="grid md:grid-cols-3 gap-6">
        <SectionCard title="Appointment Trends (Mock)">
          <div className="text-center text-gray-400">[Chart goes here!]</div>
        </SectionCard>
        <SectionCard title="Next Availability">
          <div>
            {myAvailability.length > 0
              ? (
                <div>
                  <div className="font-medium">{myAvailability[0].date}</div>
                  <div className="text-gray-600 text-sm">{((myAvailability[0]?.slots) || []).join(', ') || 'No slots'}</div>
                </div>
              ) : <div className="text-gray-400 text-sm">No availability set</div>
            }
          </div>
        </SectionCard>
        <SectionCard title="Notifications">
          <ul className="space-y-1 text-sm">
            <li>New appointment scheduled today.</li>
            {/* Extend with real notifications */}
          </ul>
        </SectionCard>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2">
        <TabButton label="Schedule" icon={<CalendarIcon className="w-5 h-5" />} active={activeTab === 'schedule'} onClick={() => setActiveTab('schedule')} />
        <TabButton label="Availability" icon={<ClipboardIcon className="w-5 h-5" />} active={activeTab === 'availability'} onClick={() => { setActiveTab('availability'); loadAvailability().catch(() => {}) }} />
        <TabButton label="Prescriptions" icon={<ClipboardIcon className="w-5 h-5" />} active={activeTab === 'prescriptions'} onClick={() => { setActiveTab('prescriptions'); loadPatients().catch(() => {}) }} />
        <TabButton label="Patients" icon={<UsersIcon className="w-5 h-5" />} active={activeTab === 'patients'} onClick={() => { setActiveTab('patients'); loadPatients().catch(() => {}) }} />
        <TabButton label="AI Assistant" icon={<SparklesIcon className="w-5 h-5" />} active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} />
      </div>

      {/* Main Content Area */}
      {activeTab === 'schedule' && (
        <SectionCard title="My Appointments">
          <div className="divide-y">
            {appointments.map(a => (
              <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium capitalize">{a.status}</div>
                  <div className="text-sm text-gray-600">{new Date(a.scheduleAt).toLocaleString()}</div>
                  <div className="text-xs text-gray-500">Patient: {a.patientId}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-2 py-1.5 rounded border text-xs" onClick={() => openPatientModal(a.patientId)}>View Patient</button>
                  <button className="px-2 py-1.5 rounded border text-xs disabled:opacity-50" disabled={updatingApptId===a.id || a.status==='completed'} onClick={() => updateAppointmentStatus(a.id, 'completed')}>{updatingApptId===a.id? '...' : 'Mark Completed'}</button>
                  <button className="px-2 py-1.5 rounded bg-red-600 text-white text-xs disabled:opacity-50" disabled={updatingApptId===a.id || a.status==='cancelled'} onClick={() => updateAppointmentStatus(a.id, 'cancelled')}>Cancel</button>
                </div>
              </div>
            ))}
            {appointments.length === 0 && !appointmentsLoading && <div className="p-3 text-sm text-gray-500">No appointments</div>}
            {appointmentsLoading && <div className="p-3 text-sm text-gray-500">Loading...</div>}
          </div>
        </SectionCard>
      )}

      {activeTab === 'availability' && (
        <div className="space-y-4">
          <SectionCard title="Set Availability">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input className="border rounded p-2" type="date" value={availDate} onChange={e => setAvailDate(e.target.value)} />
              <input className="border rounded p-2" placeholder="Slots CSV (e.g., 09:00,09:30,10:00)" value={availSlots} onChange={e => setAvailSlots(e.target.value)} />
              <button onClick={saveAvailability} className="px-3 py-2 rounded bg-indigo-600 text-white disabled:opacity-50" disabled={savingAvailability || !availDate || !availSlots}> {savingAvailability? 'Saving...' : 'Save'} </button>
            </div>
          </SectionCard>
          <SectionCard title="My Availability">
            <div className="divide-y">
              {myAvailability.map(av => (
                <div key={av.id} className="py-3">
                  <div className="font-medium">{av.date}</div>
                  <div className="text-sm text-gray-600">{(av.slots || []).join(', ') || 'No slots'}</div>
                </div>
              ))}
              {myAvailability.length === 0 && !availabilityLoading && <div className="p-3 text-sm text-gray-500">No availability set</div>}
              {availabilityLoading && <div className="p-3 text-sm text-gray-500">Loading...</div>}
            </div>
          </SectionCard>
        </div>
      )}

      {activeTab === 'prescriptions' && (
        <SectionCard title="Create Prescription">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select className="border rounded p-2" value={selectedPatient} onChange={e => setSelectedPatient(e.target.value)}>
              <option value="">Select patient</option>
              {patients.map(p => <option key={p.id} value={p.id}>{p.fullName}</option>)}
            </select>
            <div className="relative">
              <input className="border rounded p-2 w-full" placeholder="Search patient (name/email/phone)" value={patientQuery} onChange={e => searchPatients(e.target.value)} />
              {patientResults.length > 0 && (
                <div className="absolute z-10 bg-white border rounded w-full max-h-40 overflow-auto shadow">
                  {patientResults.map(p => (
                    <button type="button" key={p.id} onClick={() => choosePatient(p.id)} className="w-full text-left px-2 py-1 hover:bg-gray-50 text-sm">
                      {(p.fullName || 'Unnamed')} — {p.email || 'no email'}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <textarea className="border rounded p-2" placeholder="Diagnosis" value={diagnosis} onChange={e => setDiagnosis(e.target.value)} />
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm font-medium">Medicines</div>
                <button onClick={addMedicineRow} className="px-3 py-1.5 rounded border text-sm">Add</button>
              </div>
              <div className="space-y-2">
                {medicines.map((m, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2">
                    <input className="border rounded p-2" placeholder="Name" value={m.name} onChange={e => updateMedicine(i, 'name', e.target.value)} />
                    <input className="border rounded p-2" placeholder="Dose" value={m.dose || ''} onChange={e => updateMedicine(i, 'dose', e.target.value)} />
                    <input className="border rounded p-2" placeholder="Frequency" value={m.frequency || ''} onChange={e => updateMedicine(i, 'frequency', e.target.value)} />
                    <input className="border rounded p-2" placeholder="Days" value={m.days || ''} onChange={e => updateMedicine(i, 'days', Number(e.target.value || 0))} />
                  </div>
                ))}
                {medicines.length === 0 && <div className="text-sm text-gray-500">No medicines</div>}
              </div>
            </div>
            <div className="md:col-span-2">
              <button onClick={savePrescription} className="px-3 py-2 rounded bg-indigo-600 text-white disabled:opacity-50" disabled={savingPrescription || !selectedPatient || !diagnosis}>{savingPrescription? 'Saving...' : 'Save Prescription'}</button>
            </div>
          </div>
        </SectionCard>
      )}

      {activeTab === 'patients' && (
        <SectionCard
          title="My Patients"
          actions={<button onClick={loadPatients} className="px-3 py-1.5 rounded border text-sm">Refresh</button>}
        >
          <div className="divide-y">
            {patients.map(p => (
              <div key={p.id} className="py-3">
                <div className="font-medium">{p.fullName}</div>
                <div className="text-sm text-gray-600">{p.email}</div>
              </div>
            ))}
            {patients.length === 0 && !patientsLoading && <div className="p-3 text-sm text-gray-500">No patients</div>}
            {patientsLoading && <div className="p-3 text-sm text-gray-500">Loading...</div>}
          </div>
        </SectionCard>
      )}

      {activeTab === 'ai' && (
        <SectionCard title="AI Assistant">
          <div className="space-y-3">
            <input className="border rounded p-2 w-full" value={aiSymptoms} onChange={e => setAiSymptoms(e.target.value)} placeholder="comma-separated symptoms" />
            <button onClick={runAi} className="px-3 py-2 rounded bg-indigo-600 text-white">Analyze</button>
            <ul className="list-disc pl-5 text-sm">
              {aiPredictions.map((p, i) => (
                <li key={i}><span className="font-medium">{p.disease}</span> — {(p.probability * 100).toFixed(1)}%</li>
              ))}
            </ul>
          </div>
        </SectionCard>
      )}
    </div>

    {/* Patient Quick View Modal */}
    {patientModalId && (
      <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
        <div className="bg-white rounded shadow-lg p-4 w-full max-w-md">
          <div className="flex items-center justify-between mb-2">
            <div className="font-semibold">Patient Details</div>
            <button className="text-sm text-gray-600" onClick={() => { setPatientModalId(null); setPatientModalData(null) }}>Close</button>
          </div>
          {patientModalLoading && <div className="text-sm text-gray-500">Loading...</div>}
          {!patientModalLoading && patientModalData && (
            <div className="space-y-1 text-sm">
              <div><span className="text-gray-500">Name:</span> {patientModalData?.fullName || '—'}</div>
              <div><span className="text-gray-500">Email:</span> {patientModalData?.email || '—'}</div>
              <div><span className="text-gray-500">ID:</span> {patientModalData?.id}</div>
              <div><span className="text-gray-500">Age:</span> {patientModalData?.profile?.age ?? '—'}</div>
              <div><span className="text-gray-500">Gender:</span> {patientModalData?.profile?.gender ?? '—'}</div>
              <div><span className="text-gray-500">Contact:</span> {patientModalData?.profile?.contact ?? '—'}</div>
              <div><span className="text-gray-500">Address:</span> {patientModalData?.profile?.address ?? '—'}</div>
            </div>
          )}
        </div>
      </div>
    )}
    </>
  )
}

export default DoctorDashboard
