import React, { useEffect, useState } from 'react'
import { api } from '@/api/client'
import { useSelector } from 'react-redux'
import type { RootState } from '@/store'

type Report = { id: string; title: string; createdAt?: string; finalized?: boolean }
type Order = { id: string; status: string; priority: string; tests: Array<any>; createdAt?: string }
type Slot = { id: string; machineId: string; date: string; startTime: string; endTime: string; capacity: number; bookedCount: number }

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="bg-white rounded shadow p-3 space-y-2">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </div>
)

const Notice: React.FC<{ type: 'success' | 'error' | 'info'; text: string; onClose?: () => void }> = ({ type, text, onClose }) => (
  <div className={`text-sm rounded p-2 border ${type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
    <div className="flex items-start justify-between gap-2">
      <span>{text}</span>
      {onClose && <button className="text-xs opacity-70 hover:opacity-100" onClick={onClose}>✕</button>}
    </div>
  </div>
)

const DiagnosticDashboard: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)

  // Reports
  const [patientId, setPatientId] = useState('')
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [analysis, setAnalysis] = useState<{ summary: string; alerts: string[] } | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [patientQuery, setPatientQuery] = useState('')
  const [patientResults, setPatientResults] = useState<Array<{id:string; fullName?:string; email?:string}>>([])

  // Orders
  const [ordersPatientId, setOrdersPatientId] = useState('')
  const [orders, setOrders] = useState<Order[]>([])
  const [newOrder, setNewOrder] = useState<{ patientId: string; tests: string; priority: 'normal'|'urgent'|'emergency'; notes?: string }>({ patientId: '', tests: '', priority: 'normal' })
  const [orderStatus, setOrderStatus] = useState<{ orderId: string; status: string }>({ orderId: '', status: 'scheduled' })

  // Slots/Scheduling
  const [slots, setSlots] = useState<Slot[]>([])
  const [slotFilter, setSlotFilter] = useState<{ modality?: string; date?: string }>({})
  const [createSlot, setCreateSlot] = useState<{ machineId: string; modality?: string; date: string; startTime: string; endTime: string; capacity: number }>({ machineId: '', modality: '', date: '', startTime: '', endTime: '', capacity: 1 })
  const [schedulePayload, setSchedulePayload] = useState<{ orderId: string; slotId: string }>({ orderId: '', slotId: '' })

  // Samples
  const [samplePayload, setSamplePayload] = useState<{ orderId: string; testId: string; type: string; collectionMode: 'onsite'|'home'; address?: string }>({ orderId: '', testId: '', type: 'blood', collectionMode: 'onsite' })
  const [sampleStatus, setSampleStatus] = useState<{ sampleId: string; status: string }>({ sampleId: '', status: 'collected' })
  const [traceCode, setTraceCode] = useState('')
  const [traceResult, setTraceResult] = useState<any>(null)

  // Billing
  const [billingOrderId, setBillingOrderId] = useState('')
  const [bill, setBill] = useState<any>(null)

  // UX helpers
  const [notice, setNotice] = useState<{ type: 'success'|'error'|'info'; text: string } | null>(null)
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const setBusy = (key: string, val: boolean) => setLoading(prev => ({ ...prev, [key]: val }))

  const canDoctor = user?.role === 'doctor'
  const canDiagnostic = user?.role === 'diagnostic' || user?.role === 'admin'
  const isAdmin = user?.role === 'admin'

  // Reports handlers
  const upload = async () => {
    setBusy('upload', true)
    try {
      await api.post('/diagnostic/reports', { patientId, title, content })
      setNotice({ type: 'success', text: 'Report uploaded' })
      await loadReports()
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('upload', false) }
  }
  const analyze = async () => {
    setBusy('analyze', true)
    try {
      const res = await api.post('/diagnostic/reports/analyze', { content })
      setAnalysis(res.data)
      setNotice({ type: 'success', text: 'Analysis ready' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('analyze', false) }
  }
  const loadReports = async () => {
    if (!patientId) return
    setBusy('loadReports', true)
    try {
      const res = await api.get(`/diagnostic/reports/${patientId}`)
      setReports(res.data)
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('loadReports', false) }
  }
  const finalize = async (reportId: string) => {
    setBusy(`finalize:${reportId}`, true)
    try {
      await api.post(`/diagnostic/reports/${reportId}/finalize`)
      setNotice({ type: 'success', text: 'Report finalized' })
      await loadReports()
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy(`finalize:${reportId}`, false) }
  }

  // Orders handlers
  const createOrder = async () => {
    setBusy('createOrder', true)
    try {
      const tests = newOrder.tests.split(',').map(t => ({ type: t.trim() })).filter(t => t.type)
      await api.post('/diagnostic/orders', { patientId: newOrder.patientId, tests, priority: newOrder.priority, notes: newOrder.notes })
      setNotice({ type: 'success', text: 'Order created' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('createOrder', false) }
  }
  const loadOrders = async () => {
    if (!ordersPatientId) return
    setBusy('loadOrders', true)
    try {
      const res = await api.get(`/diagnostic/orders/patient/${ordersPatientId}`)
      setOrders(res.data)
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('loadOrders', false) }
  }
  const updateOrderStatus = async () => {
    setBusy('updateOrder', true)
    try {
      await api.patch(`/diagnostic/orders/${orderStatus.orderId}/status`, { status: orderStatus.status })
      setNotice({ type: 'success', text: 'Order status updated' })
      await loadOrders()
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('updateOrder', false) }
  }

  // Slots & scheduling
  const loadSlots = async () => {
    setBusy('loadSlots', true)
    try {
      const params: Record<string, string> = {}
      if (slotFilter.modality) params.modality = slotFilter.modality
      if (slotFilter.date) params.date = slotFilter.date
      const res = await api.get('/diagnostic/slots', { params })
      setSlots(res.data)
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('loadSlots', false) }
  }
  const addSlot = async () => {
    setBusy('addSlot', true)
    try {
      await api.post('/diagnostic/slots', createSlot)
      setNotice({ type: 'success', text: 'Slot created' })
      await loadSlots()
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('addSlot', false) }
  }
  const schedule = async () => {
    setBusy('schedule', true)
    try {
      await api.post(`/diagnostic/orders/${schedulePayload.orderId}/schedule`, { slotId: schedulePayload.slotId })
      setNotice({ type: 'success', text: 'Order scheduled' })
      await loadOrders()
      await loadSlots()
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('schedule', false) }
  }

  // Samples
  const createSample = async () => {
    setBusy('createSample', true)
    try {
      await api.post('/diagnostic/samples', samplePayload)
      setNotice({ type: 'success', text: 'Sample created' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('createSample', false) }
  }
  const setSample = async () => {
    setBusy('setSample', true)
    try {
      await api.patch(`/diagnostic/samples/${sampleStatus.sampleId}/status`, { status: sampleStatus.status })
      setNotice({ type: 'success', text: 'Sample status updated' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('setSample', false) }
  }
  const traceSample = async () => {
    setBusy('trace', true)
    try {
      const res = await api.get(`/diagnostic/samples/code/${traceCode}/trace`)
      setTraceResult(res.data)
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('trace', false) }
  }

  // Billing
  const generateBill = async () => {
    setBusy('genBill', true)
    try {
      await api.post(`/diagnostic/billing/${billingOrderId}/generate`)
      const res = await api.get(`/diagnostic/billing/${billingOrderId}`)
      setBill(res.data)
      setNotice({ type: 'success', text: 'Bill generated' })
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('genBill', false) }
  }
  const getBill = async () => {
    setBusy('getBill', true)
    try {
      const res = await api.get(`/diagnostic/billing/${billingOrderId}`)
      setBill(res.data)
    } catch (e: any) {
      setNotice({ type: 'error', text: e.message })
    } finally { setBusy('getBill', false) }
  }

  useEffect(() => {
    // Autoload slots for convenience
    loadSlots()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // When logged in as patient, auto-fill patientId fields
  useEffect(() => {
    if (user?.role === 'patient' && user?.id) {
      setPatientId(prev => prev || user.id)
      setOrdersPatientId(prev => prev || user.id)
    }
  }, [user])

  // Patient search
  const searchPatients = async (q: string) => {
    setPatientQuery(q)
    if (!q || q.length < 2) { setPatientResults([]); return }
    const res = await api.get('/diagnostic/patients/search', { params: { q } })
    setPatientResults(res.data)
  }
  const choosePatient = (id: string) => {
    setPatientId(id)
    setOrdersPatientId(id)
    setPatientResults([])
    setPatientQuery('')
  }

  return (
    <div className="space-y-6">
      {notice && (
        <Notice type={notice.type} text={notice.text} onClose={() => setNotice(null)} />
      )}
      {/* Reports */}
      <Section title="Reports (Upload, Analyze, List)">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2">
            <input className="border p-2 rounded w-full" placeholder="Patient ID" value={patientId} onChange={e => setPatientId(e.target.value)} disabled={user?.role==='patient'} />
            {user?.role !== 'patient' && (
              <div className="relative">
                <input className="border p-2 rounded w-full" placeholder="Search patient (name/email/phone)" value={patientQuery} onChange={e => searchPatients(e.target.value)} />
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
            )}
            <input className="border p-2 rounded w-full" placeholder="Title" value={title} onChange={e => setTitle(e.target.value)} />
            <textarea className="border p-2 rounded w-full h-32" placeholder="Content" value={content} onChange={e => setContent(e.target.value)} />
            <div className="flex gap-2">
              {canDiagnostic && <button onClick={upload} disabled={loading.upload} className="px-3 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading.upload ? 'Saving...' : 'Save'}</button>}
              <button onClick={analyze} disabled={loading.analyze} className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-60">{loading.analyze ? 'Analyzing...' : 'Analyze'}</button>
              <button onClick={loadReports} disabled={loading.loadReports} className="px-3 py-2 bg-gray-700 text-white rounded disabled:opacity-60">{loading.loadReports ? 'Loading...' : 'Load Reports'}</button>
            </div>
          </div>
          <div className="space-y-2">
            {analysis && (
              <div className="border rounded p-2">
                <div className="font-semibold">AI Analysis</div>
                <p className="text-sm mb-1">{analysis.summary}</p>
                <div className="text-xs text-gray-600">Alerts: {analysis.alerts.join(', ') || 'None'}</div>
              </div>
            )}
            <div className="border rounded p-2 max-h-64 overflow-auto">
              <div className="font-semibold mb-1">Reports</div>
              <ul className="text-sm space-y-1">
                {reports.map(r => (
                  <li key={r.id} className="flex items-center justify-between gap-2">
                    <span>{r.title} <span className="text-xs text-gray-500">{r.createdAt}</span></span>
                    <div className="flex items-center gap-2">
                      {r.finalized ? (
                        <span className="text-xs px-2 py-0.5 rounded bg-green-100 text-green-700">Finalized</span>
                      ) : (
                        canDiagnostic && <button onClick={() => finalize(r.id)} disabled={loading[`finalize:${r.id}`]} className="text-xs px-2 py-1 bg-gray-800 text-white rounded disabled:opacity-60">{loading[`finalize:${r.id}`] ? 'Finalizing...' : 'Finalize'}</button>
                      )}
                  </div>
                  </li>
                ))}
                {reports.length === 0 && <li className="text-xs text-gray-500">No reports</li>}
              </ul>
            </div>
          </div>
        </div>
      </Section>

      {/* Orders */}
      <Section title="Orders">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {canDoctor && (
            <div className="space-y-2">
              <input className="border p-2 rounded w-full" placeholder="Patient ID" value={newOrder.patientId} onChange={e => setNewOrder({ ...newOrder, patientId: e.target.value })} />
              <input className="border p-2 rounded w-full" placeholder="Tests (comma separated: blood, MRI, CT)" value={newOrder.tests} onChange={e => setNewOrder({ ...newOrder, tests: e.target.value })} />
              <div className="flex gap-2 items-center">
                <label className="text-sm">Priority</label>
                <select className="border p-2 rounded" value={newOrder.priority} onChange={e => setNewOrder({ ...newOrder, priority: e.target.value as any })}>
                  <option value="normal">normal</option>
                  <option value="urgent">urgent</option>
                  <option value="emergency">emergency</option>
                </select>
              </div>
              <textarea className="border p-2 rounded w-full h-20" placeholder="Notes" onChange={e => setNewOrder({ ...newOrder, notes: e.target.value })} />
              <button onClick={createOrder} disabled={loading.createOrder} className="px-3 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading.createOrder ? 'Creating...' : 'Create Order'}</button>
            </div>
          )}
          <div className="space-y-2">
            <div className="flex gap-2">
              <input className="border p-2 rounded w-full" placeholder="Patient ID" value={ordersPatientId} onChange={e => setOrdersPatientId(e.target.value)} disabled={user?.role==='patient'} />
              <button onClick={loadOrders} disabled={loading.loadOrders} className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-60">{loading.loadOrders ? 'Loading...' : 'Load Orders'}</button>
            </div>
            <div className="border rounded p-2 max-h-64 overflow-auto">
              <ul className="text-sm space-y-1">
                {orders.map(o => (
                  <li key={o.id} className="flex items-center justify-between gap-2">
                    <span>#{o.id.slice(-6)} — {o.status} — {o.priority} — tests:{o.tests?.length ?? 0}</span>
                    <div className="flex gap-2">
                      {canDiagnostic && <button className="text-xs px-2 py-1 bg-gray-800 text-white rounded" onClick={() => setOrderStatus({ orderId: o.id, status: orderStatus.status })}>Use for Status</button>}
                      <button className="text-xs px-2 py-1 bg-gray-700 text-white rounded" onClick={() => setSchedulePayload({ ...schedulePayload, orderId: o.id })}>Use for Schedule</button>
                    </div>
                  </li>
                ))}
                {orders.length === 0 && <li className="text-xs text-gray-500">No orders</li>}
              </ul>
            </div>
            {canDiagnostic && (
              <div className="flex gap-2 items-center">
                <input className="border p-2 rounded" placeholder="Order ID" value={orderStatus.orderId} onChange={e => setOrderStatus({ ...orderStatus, orderId: e.target.value })} />
                <select className="border p-2 rounded" value={orderStatus.status} onChange={e => setOrderStatus({ ...orderStatus, status: e.target.value })}>
                  <option value="pending">pending</option>
                  <option value="scheduled">scheduled</option>
                  <option value="in_progress">in_progress</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
                <button onClick={updateOrderStatus} disabled={loading.updateOrder} className="px-3 py-2 bg-gray-700 text-white rounded disabled:opacity-60">{loading.updateOrder ? 'Updating...' : 'Update'}</button>
              </div>
            )}
          </div>
        </div>
      </Section>

      {/* Slots & Scheduling */}
      <Section title="Slots & Scheduling">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2">
            <div className="flex gap-2 items-center">
              <input className="border p-2 rounded" placeholder="Modality (e.g., MRI)" value={slotFilter.modality || ''} onChange={e => setSlotFilter({ ...slotFilter, modality: e.target.value })} />
              <input className="border p-2 rounded" type="date" value={slotFilter.date || ''} onChange={e => setSlotFilter({ ...slotFilter, date: e.target.value })} />
              <button onClick={loadSlots} disabled={loading.loadSlots} className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-60">{loading.loadSlots ? 'Loading...' : 'Refresh'}</button>
            </div>
            <div className="border rounded p-2 max-h-64 overflow-auto">
              <ul className="text-sm space-y-1">
                {slots.map(s => (
                  <li key={s.id} className="flex items-center justify-between gap-2">
                    <span>{s.machineId} {('modality' in s && (s as any).modality) ? `(${(s as any).modality})` : ''} — {s.date} {s.startTime}-{s.endTime} ({s.bookedCount}/{s.capacity})</span>
                    <button className="text-xs px-2 py-1 bg-gray-700 text-white rounded" onClick={() => setSchedulePayload({ ...schedulePayload, slotId: s.id })}>Use</button>
                  </li>
                ))}
                {slots.length === 0 && <li className="text-xs text-gray-500">No slots</li>}
              </ul>
            </div>
          </div>
          <div className="space-y-2">
            {isAdmin && (
              <div className="space-y-2">
                <div className="font-semibold">Create Slot (Admin)</div>
                <div className="grid grid-cols-2 gap-2">
                  <input className="border p-2 rounded" placeholder="Machine ID" value={createSlot.machineId} onChange={e => setCreateSlot({ ...createSlot, machineId: e.target.value })} />
                  <input className="border p-2 rounded" placeholder="Modality (optional)" value={createSlot.modality || ''} onChange={e => setCreateSlot({ ...createSlot, modality: e.target.value })} />
                  <input className="border p-2 rounded" type="date" value={createSlot.date} onChange={e => setCreateSlot({ ...createSlot, date: e.target.value })} />
                  <input className="border p-2 rounded" placeholder="Start (HH:MM)" value={createSlot.startTime} onChange={e => setCreateSlot({ ...createSlot, startTime: e.target.value })} />
                  <input className="border p-2 rounded" placeholder="End (HH:MM)" value={createSlot.endTime} onChange={e => setCreateSlot({ ...createSlot, endTime: e.target.value })} />
                  <input className="border p-2 rounded" type="number" placeholder="Capacity" value={createSlot.capacity} onChange={e => setCreateSlot({ ...createSlot, capacity: Number(e.target.value) })} />
                </div>
                <button onClick={addSlot} disabled={loading.addSlot} className="px-3 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading.addSlot ? 'Adding...' : 'Add Slot'}</button>
              </div>
            )}
            <div className="space-y-2">
              <div className="font-semibold">Schedule Order</div>
              <div className="flex gap-2">
                <input className="border p-2 rounded" placeholder="Order ID" value={schedulePayload.orderId} onChange={e => setSchedulePayload({ ...schedulePayload, orderId: e.target.value })} />
                <input className="border p-2 rounded" placeholder="Slot ID" value={schedulePayload.slotId} onChange={e => setSchedulePayload({ ...schedulePayload, slotId: e.target.value })} />
                <button onClick={schedule} disabled={loading.schedule} className="px-3 py-2 bg-gray-700 text-white rounded disabled:opacity-60">{loading.schedule ? 'Scheduling...' : 'Schedule'}</button>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* Samples */}
      {canDiagnostic && (
        <Section title="Samples">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-2">
              <div className="font-semibold">Create Sample</div>
              <div className="grid grid-cols-2 gap-2">
                <input className="border p-2 rounded" placeholder="Order ID" value={samplePayload.orderId} onChange={e => setSamplePayload({ ...samplePayload, orderId: e.target.value })} />
                <input className="border p-2 rounded" placeholder="Test ID (optional)" value={samplePayload.testId} onChange={e => setSamplePayload({ ...samplePayload, testId: e.target.value })} />
                <select className="border p-2 rounded" value={samplePayload.type} onChange={e => setSamplePayload({ ...samplePayload, type: e.target.value })}>
                  <option value="blood">blood</option>
                  <option value="urine">urine</option>
                  <option value="tissue">tissue</option>
                </select>
                <select className="border p-2 rounded" value={samplePayload.collectionMode} onChange={e => setSamplePayload({ ...samplePayload, collectionMode: e.target.value as any })}>
                  <option value="onsite">onsite</option>
                  <option value="home">home</option>
                </select>
                <input className="border p-2 rounded col-span-2" placeholder="Address (if home)" value={samplePayload.address || ''} onChange={e => setSamplePayload({ ...samplePayload, address: e.target.value })} />
              </div>
              <button onClick={createSample} disabled={loading.createSample} className="px-3 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading.createSample ? 'Creating...' : 'Create Sample'}</button>
            </div>
            <div className="space-y-2">
              <div className="font-semibold">Update Sample Status</div>
              <div className="flex gap-2">
                <input className="border p-2 rounded" placeholder="Sample ID" value={sampleStatus.sampleId} onChange={e => setSampleStatus({ ...sampleStatus, sampleId: e.target.value })} />
                <select className="border p-2 rounded" value={sampleStatus.status} onChange={e => setSampleStatus({ ...sampleStatus, status: e.target.value })}>
                  <option value="pending">pending</option>
                  <option value="collected">collected</option>
                  <option value="in_transit">in_transit</option>
                  <option value="received">received</option>
                  <option value="processing">processing</option>
                  <option value="tested">tested</option>
                  <option value="archived">archived</option>
                </select>
                <button onClick={setSample} disabled={loading.setSample} className="px-3 py-2 bg-gray-700 text-white rounded disabled:opacity-60">{loading.setSample ? 'Updating...' : 'Update'}</button>
              </div>
              <div className="font-semibold">Trace Sample</div>
              <div className="flex gap-2">
                <input className="border p-2 rounded" placeholder="Sample Code" value={traceCode} onChange={e => setTraceCode(e.target.value)} />
                <button onClick={traceSample} disabled={loading.trace} className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-60">{loading.trace ? 'Tracing...' : 'Trace'}</button>
              </div>
              {traceResult && (
                <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-48">{JSON.stringify(traceResult, null, 2)}</pre>
              )}
            </div>
          </div>
        </Section>
      )}

      {/* Billing */}
      <Section title="Billing">
        <div className="flex flex-col md:flex-row gap-2 items-start md:items-end">
          <input className="border p-2 rounded" placeholder="Order ID" value={billingOrderId} onChange={e => setBillingOrderId(e.target.value)} />
          {canDiagnostic && <button onClick={generateBill} disabled={loading.genBill} className="px-3 py-2 bg-indigo-600 text-white rounded disabled:opacity-60">{loading.genBill ? 'Generating...' : 'Generate Bill'}</button>}
          <button onClick={getBill} disabled={loading.getBill} className="px-3 py-2 bg-gray-900 text-white rounded disabled:opacity-60">{loading.getBill ? 'Loading...' : 'Get Bill'}</button>
        </div>
        {bill && <pre className="text-xs bg-gray-50 p-2 rounded overflow-auto max-h-48 mt-2">{JSON.stringify(bill, null, 2)}</pre>}
      </Section>
    </div>
  )
}

export default DiagnosticDashboard