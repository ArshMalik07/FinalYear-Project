import React, { useEffect, useState } from 'react'
import { api } from '@/api/client'

const StoreDashboard: React.FC = () => {
  const [medicines, setMedicines] = useState<any[]>([])
  const [form, setForm] = useState({ name: '', sku: '', price: '0', quantity: '0', expiry: '' })

  const load = () => api.get('/store/medicines').then(r => setMedicines(r.data)).catch(() => setMedicines([]))
  useEffect(() => { load() }, [])

  const addMedicine = async () => {
    const payload = { ...form, price: parseFloat(form.price), quantity: parseInt(form.quantity) }
    await api.post('/store/medicines', payload)
    setForm({ name: '', sku: '', price: '0', quantity: '0', expiry: '' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded shadow p-3 space-y-2">
        <h2 className="text-lg font-semibold">Add Medicine</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className="border p-2 rounded" placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <input className="border p-2 rounded" placeholder="SKU" value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} />
          <input className="border p-2 rounded" placeholder="Price" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
          <input className="border p-2 rounded" placeholder="Quantity" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
          <input className="border p-2 rounded col-span-2" placeholder="Expiry (YYYY-MM-DD)" value={form.expiry} onChange={e => setForm({ ...form, expiry: e.target.value })} />
        </div>
        <button onClick={addMedicine} className="px-3 py-2 bg-indigo-600 text-white rounded">Save</button>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-2">Inventory</h2>
        <div className="bg-white rounded shadow divide-y">
          {medicines.map(m => (
            <div key={m.id} className="p-3 flex items-center justify-between">
              <div className="font-medium">{m.name} <span className="text-sm text-gray-500">({m.sku})</span></div>
              <div className="text-sm text-gray-600">Qty: {m.quantity} | ${m.price}</div>
            </div>
          ))}
          {medicines.length === 0 && <div className="p-3 text-sm text-gray-500">No medicines</div>}
        </div>
      </div>
    </div>
  )
}

export default StoreDashboard 