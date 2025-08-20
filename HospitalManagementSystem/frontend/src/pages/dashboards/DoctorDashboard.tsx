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

type Appointment = { id: string; patientId: string; scheduleAt: string; status: string }
type Availability = { id: string; date: string; slots: string[] }
type Patient = { id: string; fullName: string; email: string; profile?: any }

const InfoCard = ({ title, value, icon }) => (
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
  const [activeTab, setActiveTab] = useState<'schedule' | 'availability' | 'prescriptions' | 'reports' | 'ai' | 'patients'>('schedule')
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedPatient, setSelectedPatient] = useState<string>('')
  const [diagnosis, setDiagnosis] = useState('')
  const [medicines, setMedicines] = useState<Array<{ name: string; dose?: string; frequency?: string; days?: number }>>([])
  const [availDate, setAvailDate] = useState('')
  const [availSlots, setAvailSlots] = useState<string>('')
  const [myAvailability, setMyAvailability] = useState<Availability[]>([])
  const [aiSymptoms, setAiSymptoms] = useState('fever, cough')
  const [aiPredictions, setAiPredictions] = useState<Array<{ disease: string; probability: number }>>([])

  const loadAppointments = async () => {
    const r = await api.get('/doctor/appointments')
    setAppointments(r.data)
  }
  const loadPatients = async () => {
    const r = await api.get('/doctor/patients')
    setPatients(r.data)
  }
  const loadAvailability = async () => {
    const r = await api.get('/doctor/availability')
    setMyAvailability(r.data)
  }

  useEffect(() => {
    loadAppointments().catch(() => setAppointments([]))
    loadPatients().catch(() => setPatients([]))
  }, [])

  const savePrescription = async () => {
    if (!selectedPatient || !diagnosis) return
    await api.post('/doctor/prescriptions', { patientId: selectedPatient, diagnosis, medicines })
    setDiagnosis('')
    setMedicines([])
    setSelectedPatient('')
    alert('Prescription saved')
  }

  const addMedicineRow = () => setMedicines(prev => [...prev, { name: '' }])
  const updateMedicine = (idx: number, key: string, value: any) => setMedicines(prev => prev.map((m, i) => i === idx ? { ...m, [key]: value } : m))

  const saveAvailability = async () => {
    if (!availDate) return
    const slots = availSlots.split(',').map(s => s.trim()).filter(Boolean)
    await api.post('/doctor/availability', { date: availDate, slots })
    setAvailSlots('')
    await loadAvailability()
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
                  <div className="text-gray-600 text-sm">{(myAvailability.slots || []).join(', ') || 'No slots'}</div>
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
              <div key={a.id} className="py-3">
                <div className="font-medium">{a.status}</div>
                <div className="text-sm text-gray-600">{new Date(a.scheduleAt).toLocaleString()}</div>
                <div className="text-xs text-gray-500">Patient: {a.patientId}</div>
              </div>
            ))}
            {appointments.length === 0 && <div className="p-3 text-sm text-gray-500">No appointments</div>}
          </div>
        </SectionCard>
      )}

      {activeTab === 'availability' && (
        <div className="space-y-4">
          <SectionCard title="Set Availability">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input className="border rounded p-2" type="date" value={availDate} onChange={e => setAvailDate(e.target.value)} />
              <input className="border rounded p-2" placeholder="Slots CSV (e.g., 09:00,09:30,10:00)" value={availSlots} onChange={e => setAvailSlots(e.target.value)} />
              <button onClick={saveAvailability} className="px-3 py-2 rounded bg-indigo-600 text-white">Save</button>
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
              {myAvailability.length === 0 && <div className="p-3 text-sm text-gray-500">No availability set</div>}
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
              <button onClick={savePrescription} className="px-3 py-2 rounded bg-indigo-600 text-white">Save Prescription</button>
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
            {patients.length === 0 && <div className="p-3 text-sm text-gray-500">No patients</div>}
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
  )
}

export default DoctorDashboard
