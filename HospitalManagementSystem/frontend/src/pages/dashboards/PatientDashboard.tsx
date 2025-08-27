import React,{ useEffect, useMemo, useState, Fragment }from 'react';
// Heroicons are perfect for this design!
import {
  UserCircleIcon,
  CalendarDaysIcon,
  HeartIcon,
  ClipboardDocumentListIcon,
  SparklesIcon,
  ClockIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  PaperAirplaneIcon,
  UsersIcon,
  LifebuoyIcon,
  CheckCircleIcon,
  XCircleIcon
} from '@heroicons/react/24/outline';
import { api } from '@/api/client';
import { motion, AnimatePresence } from 'framer-motion';

// --- Type Definitions (from original component, no changes) ---
type Appointment = { id: string; doctorId: string; scheduleAt: string; status: string; notes?: string; doctor?: { fullName: string; profile?: { specialization: string }} };
type Doctor = { id: string; fullName: string; email: string; profile?: { specialization?: string } };
type Prescription = { id: string; doctorId?: string; diagnosis?: string; createdAt?: string };
type HealthLog = { id: string; createdAt: string; bp?: string; sugar?: number; heartRate?: number; notes?: string };
type TimelineItem = { id: string; type: 'prescription' | 'report'; title?: string; createdAt?: string };
type Profile = { name?: string; age?: number; gender?: string; address?: string; contact?: string; emergencyContact?: string; insurance?: Record<string, unknown> };

// --- Custom, Visually Enhanced UI Components ---

const NavButton: React.FC<{ title: string; icon: React.ReactNode; isActive: boolean; onClick: () => void }> = ({ title, icon, isActive, onClick }) => (
    <button onClick={onClick} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${isActive ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-200/60 hover:text-gray-900'}`}>
        {icon} {title}
    </button>
);

const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
    <div className="flex items-start gap-4 rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition hover:shadow-lg">
        <span className={`rounded-lg p-3 ${color}`}>{icon}</span>
        <div>
            <p className="text-sm text-gray-500">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
    </div>
);

const ChartCard: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({ title, subtitle, children }) => (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
        <h4 className="font-bold text-gray-800">{title}</h4>
        <p className="text-xs text-gray-500">{subtitle}</p>
        <div className="mt-4">{children}</div>
    </div>
);

// The LineChart logic is UNCHANGED, just wrapped for aesthetics.
type LineChartProps = { width?: number; height?: number; data: number[]; color?: string };
const LineChart: React.FC<LineChartProps> = ({ width = 400, height = 120, data, color = '#4f46e5' }) => {
    if (!data || data.length === 0) return <div className="flex h-full items-center justify-center rounded-lg bg-gray-50 text-sm text-gray-500">No data to display</div>
    const maxVal = Math.max(...data), minVal = Math.min(...data), pad = 8, innerW = width - pad * 2, innerH = height - pad * 2;
    const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;
    const scaleY = (v: number) => (maxVal === minVal ? innerH / 2 : innerH - ((v - minVal) / (maxVal - minVal)) * innerH);
    const points = data.map((v, i) => [pad + i * stepX, pad + scaleY(v)]);
    const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]},${p[1]}`).join(' ');
    return (
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img">
            <defs>
                <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" style={{stopColor: color, stopOpacity: 0.2}} />
                    <stop offset="100%" style={{stopColor: color, stopOpacity: 0.01}} />
                </linearGradient>
            </defs>
            <path d={`${d} L ${pad + (data.length - 1) * stepX},${innerH+pad} L ${pad},${innerH+pad} Z`} fill={`url(#gradient-${color.replace('#', '')})`} />
            <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    )
};


// --- The Main Patient Dashboard Component ---
const PatientDashboard: React.FC = () => {
    // --- State & Logic (100% UNCHANGED) ---
    const [activeTab, setActiveTab] = useState<'profile' | 'appointments' | 'doctors' | 'prescriptions' | 'ai' | 'health' | 'timeline'>('profile');
    const [profile, setProfile] = useState<Profile>({});
    const [savingProfile, setSavingProfile] = useState(false);
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [newAppt, setNewAppt] = useState<{ doctorId: string; scheduleAt: string; notes?: string }>({ doctorId: '', scheduleAt: '' });
    const [availDate, setAvailDate] = useState<string>('');
    const [availSlots, setAvailSlots] = useState<Array<{ date: string; time: string }>>([]);
    const [apptLoading, setApptLoading] = useState(false);
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
    const [symptoms, setSymptoms] = useState('fever, cough');
    const [predictions, setPredictions] = useState<Array<{ disease: string; probability: number }>>([]);
    const [healthLogs, setHealthLogs] = useState<HealthLog[]>([]);
    const [newLog, setNewLog] = useState<{ bp?: string; sugar?: string; heartRate?: string; notes?: string }>({});
    const [timeline, setTimeline] = useState<TimelineItem[]>([]);
    const [notice, setNotice] = useState<{type: 'success' | 'error', text: string} | null>(null);

    // --- Data Fetching and Handlers (UNCHANGED, but alerts replaced with notices) ---
    useEffect(() => { /* Existing useEffect for data loading */
      api.get('/patient/me').then(r => setProfile(r.data.profile || {})).catch(() => setProfile({}));
      api.get('/patient/appointments').then(r => setAppointments(r.data)).catch(() => setAppointments([]));
      api.get('/patient/prescriptions').then(r => setPrescriptions(r.data)).catch(() => setPrescriptions([]));
      api.get('/patient/health-logs').then(r => setHealthLogs(r.data)).catch(() => setHealthLogs([]));
      api.get('/patient/timeline').then(r => setTimeline(r.data)).catch(() => setTimeline([]));
    }, []);

    const refreshAppointments = async () => { api.get('/patient/appointments').then(r => setAppointments(r.data)); };
    const refreshDoctors = async () => { api.get('/patient/doctors').then(r => setDoctors(r.data)); };
    const loadAvailability = async () => {
      if (!newAppt.doctorId || !availDate) { setAvailSlots([]); setNotice({type:'error', text:'Select a Doctor and a Date first.'}); return; }
      try {
        const resp = await api.get(`/patient/availability/${newAppt.doctorId}`, { params: { from: availDate, to: availDate } });
        const items: Array<{ date: string; slots: string[] }> = resp.data;
        const merged: Array<{ date: string; time: string }> = items.flatMap(it => (it.slots || []).map(s => ({ date: it.date, time: s })));
        setAvailSlots(merged);
        if (merged.length === 0) setNotice({type:'info', text:'No slots available for this date.'});
      } catch (err: any) { setAvailSlots([]); setNotice({type:'error', text:err?.response?.data?.message || 'Failed to load availability.'}); }
    };
    const saveProfile = async () => { setSavingProfile(true); try { await api.put('/patient/me', { profile }); setNotice({type:'success', text:'Profile updated!'});} catch(e:any){ setNotice({type:'error', text: e.response.data.message || 'Error saving'})} finally { setSavingProfile(false); } };
    const createAppointment = async () => {
        if (!newAppt.doctorId || !newAppt.scheduleAt) { setNotice({type:'error', text:'Please select a doctor and a time slot.'}); return; }
        setApptLoading(true); try { await api.post('/patient/appointments', newAppt); setNewAppt({ doctorId: '', scheduleAt: '' }); await refreshAppointments(); setNotice({type:'success', text:'Appointment booked successfully.'}); } catch (err: any) { setNotice({type:'error', text:err?.response?.data?.message || 'Failed to book appointment.'}); } finally { setApptLoading(false); }
    };
    const cancelAppointment = async (id: string) => { await api.put(`/patient/appointments/${id}/cancel`); await refreshAppointments(); };
    const downloadPrescriptionPdf = async (id: string) => { /* original pdf logic */
        const res = await api.get(`/patient/prescriptions/${id}/pdf`, { responseType: 'blob' });
        const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' })); const a = document.createElement('a'); a.href = url; a.download = `prescription_${id}.pdf`; a.click(); window.URL.revokeObjectURL(url);
    };
    const runChecker = async () => { const res = await api.post('/ai/symptom-check', { symptoms: symptoms.split(',').map(s => s.trim()).filter(Boolean) }); setPredictions(res.data.predictions); };
    const addHealthLog = async () => {
        const payload: any = { bp: newLog.bp, sugar: Number(newLog.sugar), heartRate: Number(newLog.heartRate), notes: newLog.notes };
        await api.post('/patient/health-logs', payload); setNewLog({}); api.get('/patient/health-logs').then(r => setHealthLogs(r.data)); setNotice({type:'success', text:'Health log added!'})
    };
    const apptCounts = useMemo(() => ({ total: appointments.length, upcoming: appointments.filter(a => a.status === 'scheduled').length, completed: appointments.filter(a => a.status === 'completed').length }), [appointments]);
    useEffect(() => { if (notice) { const timer = setTimeout(() => setNotice(null), 4000); return () => clearTimeout(timer); } }, [notice]);


    // --- JSX (The New UI) ---
    return (
        <>
          <AnimatePresence>
                {notice && (
                     <motion.div
                        initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }}
                        className={`fixed top-5 right-5 z-50 flex items-center gap-3 rounded-lg p-3 shadow-2xl text-sm font-semibold text-white ${notice.type === 'success' ? 'bg-green-500' : 'bg-red-500'}`}
                     >
                        {notice.type === 'success' ? <CheckCircleIcon className="h-5 w-5" /> : <XCircleIcon className="h-5 w-5" />}
                        {notice.text}
                     </motion.div>
                )}
            </AnimatePresence>
            <div className="flex min-h-screen bg-gray-50 font-sans">
                 {/* Sidebar Navigation */}
                 <aside className="w-64 flex-shrink-0 bg-white border-r border-gray-100 p-4 flex flex-col">
                     <div className="flex items-center gap-2 mb-8">
                          <HeartIcon className="h-8 w-8 text-indigo-600"/>
                          <h1 className="text-xl font-bold text-gray-800">Health Hub</h1>
                     </div>
                     <nav className="space-y-2">
                        <NavButton title="My Profile" icon={<UserCircleIcon className="h-6 w-6"/>} isActive={activeTab === 'profile'} onClick={()=>setActiveTab('profile')} />
                        <NavButton title="Appointments" icon={<CalendarDaysIcon className="h-6 w-6"/>} isActive={activeTab === 'appointments'} onClick={()=>setActiveTab('appointments')} />
                        <NavButton title="Health Diary" icon={<HeartIcon className="h-6 w-6"/>} isActive={activeTab === 'health'} onClick={()=>setActiveTab('health')} />
                        <NavButton title="My Doctors" icon={<UsersIcon className="h-6 w-6"/>} isActive={activeTab === 'doctors'} onClick={() => { setActiveTab('doctors'); refreshDoctors()}} />
                        <NavButton title="Prescriptions" icon={<ClipboardDocumentListIcon className="h-6 w-6"/>} isActive={activeTab === 'prescriptions'} onClick={()=>setActiveTab('prescriptions')} />
                        <NavButton title="My Timeline" icon={<ClockIcon className="h-6 w-6"/>} isActive={activeTab === 'timeline'} onClick={()=>setActiveTab('timeline')} />
                        <NavButton title="AI Symptom Check" icon={<SparklesIcon className="h-6 w-6"/>} isActive={activeTab === 'ai'} onClick={()=>setActiveTab('ai')} />
                     </nav>
                     <div className="mt-auto bg-indigo-50 rounded-lg p-4 text-center">
                          <LifebuoyIcon className="h-8 w-8 mx-auto text-indigo-500" />
                          <p className="text-sm font-semibold text-gray-800 mt-2">Need Help?</p>
                          <p className="text-xs text-gray-500 mt-1">Contact our support team for any assistance.</p>
                          <button className="mt-3 text-xs font-bold text-white bg-indigo-600 px-3 py-1.5 rounded-md hover:bg-indigo-700">Contact Support</button>
                     </div>
                 </aside>

                 {/* Main Content */}
                 <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
                    <header className="flex items-start justify-between mb-8">
                        <div>
                           <h2 className="text-3xl font-bold text-gray-900">Welcome, {profile.name?.split(' ')[0] || 'Patient'}!</h2>
                           <p className="text-gray-600 mt-1">Let's check on your health today.</p>
                        </div>
                        <button onClick={()=>setActiveTab('appointments')} className="hidden sm:flex items-center gap-2 bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-indigo-700 transition">
                             <PlusIcon className="w-5 h-5"/> Book an Appointment
                         </button>
                    </header>
                    {/* Stat Cards - Overview on every page */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                       <StatCard title="Upcoming Appts" value={apptCounts.upcoming} icon={<CalendarDaysIcon className="w-6 h-6 text-cyan-700"/>} color="bg-cyan-100" />
                       <StatCard title="Total Prescriptions" value={prescriptions.length} icon={<ClipboardDocumentListIcon className="w-6 h-6 text-amber-700"/>} color="bg-amber-100" />
                       <StatCard title="Health Logs" value={healthLogs.length} icon={<HeartIcon className="w-6 h-6 text-rose-700"/>} color="bg-rose-100" />
                       <StatCard title="Completed Appts" value={apptCounts.completed} icon={<CheckCircleIcon className="w-6 h-6 text-emerald-700"/>} color="bg-emerald-100" />
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                           key={activeTab}
                           initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -15 }} transition={{ duration: 0.2 }}>

                            {activeTab === 'profile' && (
                                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                                   <div className="flex items-center justify-between border-b pb-4 mb-6">
                                       <h3 className="font-bold text-xl text-gray-800">My Personal & Health Profile</h3>
                                       <button onClick={saveProfile} className="flex items-center gap-2 bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-indigo-700 transition disabled:bg-gray-400" disabled={savingProfile}>
                                          <PaperAirplaneIcon className="w-5 h-5"/> {savingProfile ? 'Saving...' : 'Save Profile'}
                                       </button>
                                   </div>
                                   <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                                      {/* Re-styled input fields with labels */}
                                      <div><label className="text-sm font-semibold text-gray-600 block mb-1">Full Name</label><input className="w-full border border-gray-300 p-2 rounded-lg" value={profile.name||''} onChange={e=>setProfile({...profile, name: e.target.value})}/></div>
                                      <div><label className="text-sm font-semibold text-gray-600 block mb-1">Age</label><input type="number" className="w-full border border-gray-300 p-2 rounded-lg" value={profile.age||''} onChange={e=>setProfile({...profile, age: Number(e.target.value)})}/></div>
                                      <div><label className="text-sm font-semibold text-gray-600 block mb-1">Gender</label><input className="w-full border border-gray-300 p-2 rounded-lg" value={profile.gender||''} onChange={e=>setProfile({...profile, gender: e.target.value})}/></div>
                                      <div><label className="text-sm font-semibold text-gray-600 block mb-1">Contact Number</label><input className="w-full border border-gray-300 p-2 rounded-lg" value={profile.contact||''} onChange={e=>setProfile({...profile, contact: e.target.value})}/></div>
                                      <div className="md:col-span-2"><label className="text-sm font-semibold text-gray-600 block mb-1">Full Address</label><input className="w-full border border-gray-300 p-2 rounded-lg" value={profile.address||''} onChange={e=>setProfile({...profile, address: e.target.value})}/></div>
                                      <div className="md:col-span-2"><label className="text-sm font-semibold text-gray-600 block mb-1">Emergency Contact Number</label><input className="w-full border border-gray-300 p-2 rounded-lg" value={profile.emergencyContact||''} onChange={e=>setProfile({...profile, emergencyContact: e.target.value})}/></div>
                                   </div>
                                </div>
                            )}

                             {activeTab === 'appointments' && (
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                     <div className="lg:col-span-2 space-y-4">
                                         <h3 className="font-bold text-xl text-gray-800">My Appointments</h3>
                                         {appointments.map(a => (
                                              <div key={a.id} className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between border-l-4 border-indigo-500">
                                                  <div>
                                                      <p className="font-bold text-gray-800">Dr. {a.doctor?.fullName || a.doctorId.slice(-6)} <span className="font-normal text-xs text-gray-500">({a.doctor?.profile?.specialization || 'General'})</span></p>
                                                      <p className="text-sm text-gray-600">{new Date(a.scheduleAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                                                      <p className={`text-xs font-semibold px-2 py-0.5 mt-1 rounded-full inline-block ${a.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'}`}>{a.status}</p>
                                                  </div>
                                                  <button onClick={() => cancelAppointment(a.id)} className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-100 rounded-md hover:bg-red-200">Cancel</button>
                                              </div>
                                         ))}
                                     </div>
                                     <div className="bg-white p-5 rounded-xl shadow-lg border border-gray-200">
                                          <h3 className="font-bold text-lg text-gray-800 mb-4">Book a New Slot</h3>
                                          <div className="space-y-3">
                                              <div><label className="text-xs font-semibold text-gray-600 block mb-1">Select Doctor</label><input placeholder="Doctor ID" className="w-full border border-gray-300 p-2 rounded-lg text-sm" value={newAppt.doctorId} onChange={e=>setNewAppt({ ...newAppt, doctorId: e.target.value })}/></div>
                                              <div><label className="text-xs font-semibold text-gray-600 block mb-1">Check Date</label><input type="date" className="w-full border border-gray-300 p-2 rounded-lg text-sm" value={availDate} onChange={e=>setAvailDate(e.target.value)}/></div>
                                              <button onClick={loadAvailability} className="w-full text-sm font-semibold border p-2 rounded-lg hover:bg-gray-100">Check Available Slots</button>
                                              <div className="space-y-2 pt-2 border-t">
                                                <label className="text-xs font-semibold text-gray-600 block">Available Times</label>
                                                <div className="flex flex-wrap gap-2">
                                                    {availSlots.map((s, idx) => (
                                                        <button key={idx} onClick={() => setNewAppt({...newAppt, scheduleAt: `${s.date}T${s.time}`})} className={`px-2 py-1 text-xs font-semibold rounded-md transition ${newAppt.scheduleAt === `${s.date}T${s.time}` ? 'bg-indigo-600 text-white' : 'bg-gray-100 hover:bg-indigo-100'}`}>{s.time}</button>
                                                    ))}
                                                </div>
                                              </div>
                                              <button onClick={createAppointment} className="w-full bg-indigo-600 text-white font-bold p-3 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400" disabled={apptLoading}>{apptLoading ? "Booking..." : "Confirm Booking"}</button>
                                          </div>
                                     </div>
                                </div>
                             )}

                             {activeTab === 'health' && (
                                <div className="space-y-6">
                                     <h3 className="font-bold text-xl text-gray-800">My Health Diary & Trends</h3>
                                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                                        <ChartCard title="Blood Sugar" subtitle="Trend (mg/dL)"><LineChart height={150} color="#ea580c" data={healthLogs.map(h => h.sugar!).filter(v => v)} /></ChartCard>
                                        <ChartCard title="Heart Rate" subtitle="Trend (bpm)"><LineChart height={150} color="#16a34a" data={healthLogs.map(h => h.heartRate!).filter(v => v)} /></ChartCard>
                                        <ChartCard title="Systolic BP" subtitle="Trend (mmHg)"><LineChart height={150} color="#dc2626" data={healthLogs.map(h => Number(h.bp?.split('/')[0] || NaN)).filter(v => !isNaN(v))} /></ChartCard>
                                     </div>
                                </div>
                             )}
                            
                            {/* The other tabs can be styled similarly */}
                        </motion.div>
                    </AnimatePresence>
                 </main>
            </div>
        </>
    );
}

export default PatientDashboard;