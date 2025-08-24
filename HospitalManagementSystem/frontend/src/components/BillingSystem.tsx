import React, { useState, useEffect } from 'react'
import { api } from '@/api/client'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'

interface Order {
  id: string
  patient_id: string
  prescription_id: string
  items: Array<{
    medicine_id: string
    name: string
    price: number
    quantity: number
    total: number
  }>
  total: number
  status: string
  payment_status: string
  created_at: string
}

interface Bill {
  id: string
  order_id: string
  patient_id: string
  items: Array<{
    name: string
    price: number
    quantity: number
    total: number
  }>
  subtotal: number
  tax: number
  total: number
  payment_method: string
  payment_status: string
  insurance_coverage: number
  patient_payable: number
  created_at: string
}

const BillingSystem: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)
  const [orders, setOrders] = useState<Order[]>([])
  const [bills, setBills] = useState<Bill[]>([])
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [insuranceCoverage, setInsuranceCoverage] = useState(0)
  const [loading, setLoading] = useState(false)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  // Patient filter & picker
  const [filterPatientId, setFilterPatientId] = useState('')
  const [patientQuery, setPatientQuery] = useState('')
  const [patientResults, setPatientResults] = useState<Array<{id:string; fullName?:string; email?:string}>>([])

  useEffect(() => {
    loadOrders()
    if (user && user.role === 'patient') {
      setFilterPatientId(user.id)
    }
  }, [])

  const loadOrders = async () => {
    setLoading(true)
    try {
      const response = await api.get('/store/medicine_orders')
      setOrders(response.data)
    } catch (error) {
      console.error('Error loading orders:', error)
    } finally {
      setLoading(false)
    }
  }

  // Patient search (Picker)
  const searchPatients = async (q: string) => {
    setPatientQuery(q)
    if (!q || q.length < 2) { setPatientResults([]); return }
    const res = await api.get('/diagnostic/patients/search', { params: { q } })
    setPatientResults(res.data)
  }
  const choosePatient = (id: string) => {
    setFilterPatientId(id)
    setPatientResults([])
    setPatientQuery('')
  }

  const loadBillingReports = async () => {
    if (!startDate || !endDate) {
      alert('Please select start and end dates')
      return
    }

    setLoading(true)
    try {
      const response = await api.get(`/store/billing/reports?start_date=${startDate}&end_date=${endDate}`)
      setBills(response.data.bills)
    } catch (error) {
      console.error('Error loading billing reports:', error)
    } finally {
      setLoading(false)
    }
  }

  const createBill = async () => {
    if (!selectedOrder) {
      alert('Please select an order')
      return
    }

    try {
      const response = await api.post('/store/billing/create', {
        order_id: selectedOrder.id,
        payment_method: paymentMethod,
        insurance_coverage: parseFloat(insuranceCoverage.toString())
      })
      
      alert(`Bill generated successfully! Bill ID: ${response.data.bill_id}`)
      setSelectedOrder(null)
      loadOrders()
      loadBillingReports()
    } catch (error) {
      console.error('Error creating bill:', error)
      alert('Error creating bill')
    }
  }

  const getPaymentMethodColor = (method: string) => {
    switch (method.toLowerCase()) {
      case 'cash': return 'bg-green-100 text-green-800'
      case 'card': return 'bg-blue-100 text-blue-800'
      case 'upi': return 'bg-purple-100 text-purple-800'
      case 'wallet': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800'
      case 'pending': return 'bg-yellow-100 text-yellow-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Patient Filter */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Patient Filter</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
          <div className="md:col-span-1">
            <label className="block text-sm font-medium mb-2">Patient ID</label>
            <input
              type="text"
              value={filterPatientId}
              onChange={(e) => setFilterPatientId(e.target.value)}
              className="w-full border p-2 rounded"
              aria-label="Filter by patient ID"
              readOnly={user?.role === 'patient'}
            />
          </div>
          <div className="md:col-span-1">
            <label className="block text-sm font-medium mb-2">Search Patient</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search patient (name/email/phone)"
                value={patientQuery}
                onChange={(e) => searchPatients(e.target.value)}
                className="w-full border p-2 rounded"
                aria-label="Search patient"
                disabled={user?.role === 'patient'}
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
          </div>
          <div className="md:col-span-1 flex gap-2 items-end">
            <button
              onClick={() => setFilterPatientId('')}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
            >
              Clear Filter
            </button>
          </div>
        </div>
      </div>
      {/* Pending Orders */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Pending Orders</h2>
        <div className="space-y-4">
          {orders
            .filter(order => order.status === 'pending')
            .filter(order => !filterPatientId || order.patient_id === filterPatientId)
            .map(order => (
            <div key={order.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="font-medium">Order #{order.id.slice(-8)}</h3>
                  <p className="text-sm text-gray-600">Patient ID: {order.patient_id}</p>
                  <p className="text-sm text-gray-600">Total: ₹{order.total}</p>
                </div>
                <button
                  onClick={() => setSelectedOrder(order)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                >
                  Generate Bill
                </button>
              </div>
              
              <div className="space-y-2">
                {order.items.map((item, index) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{item.name} x {item.quantity}</span>
                    <span>₹{item.total}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
          
          {orders.filter(order => order.status === 'pending' && (!filterPatientId || order.patient_id === filterPatientId)).length === 0 && (
            <p className="text-gray-500 text-center py-4">No pending orders</p>
          )}
        </div>
      </div>

      {/* Bill Generation */}
      {selectedOrder && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Generate Bill</h2>
          <div className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Order Details</h3>
              <div className="bg-gray-50 p-4 rounded">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p><strong>Order ID:</strong> {selectedOrder.id}</p>
                    <p><strong>Patient ID:</strong> {selectedOrder.patient_id}</p>
                    <p><strong>Subtotal:</strong> ₹{selectedOrder.total}</p>
                  </div>
                  <div>
                    <p><strong>Tax (5%):</strong> ₹{(selectedOrder.total * 0.05).toFixed(2)}</p>
                    <p><strong>Total:</strong> ₹{(selectedOrder.total * 1.05).toFixed(2)}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border p-2 rounded"
                  aria-label="Select payment method"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="upi">UPI</option>
                  <option value="wallet">Digital Wallet</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Insurance Coverage (₹)</label>
                <input
                  type="number"
                  value={insuranceCoverage}
                  onChange={(e) => setInsuranceCoverage(parseFloat(e.target.value) || 0)}
                  className="w-full border p-2 rounded"
                  placeholder="0"
                  aria-label="Insurance coverage amount"
                />
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded">
              <h4 className="font-medium mb-2">Bill Summary</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>₹{selectedOrder.total}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (5%):</span>
                  <span>₹{(selectedOrder.total * 0.05).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Insurance Coverage:</span>
                  <span>-₹{insuranceCoverage}</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Patient Payable:</span>
                  <span>₹{Math.max(0, (selectedOrder.total * 1.05) - insuranceCoverage).toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={createBill}
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Generate Bill
              </button>
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-6 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Billing Reports */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Billing Reports</h2>
        
        <div className="flex gap-4 mb-4">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border p-2 rounded"
            aria-label="Start date"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border p-2 rounded"
            aria-label="End date"
          />
          <button
            onClick={loadBillingReports}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Generate Report'}
          </button>
        </div>

        {bills.filter(b => !filterPatientId || b.patient_id === filterPatientId).length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Bill ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Patient Payable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {bills.filter(b => !filterPatientId || b.patient_id === filterPatientId).map(bill => (
                  <tr key={bill.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">#{bill.id.slice(-8)}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {new Date(bill.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">₹{bill.total}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getPaymentMethodColor(bill.payment_method)}`}>
                        {bill.payment_method}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(bill.payment_status)}`}>
                        {bill.payment_status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">₹{bill.patient_payable}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default BillingSystem
