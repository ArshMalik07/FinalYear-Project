import React, { useState, useEffect } from 'react'
import { api } from '@/api/client'
import { useSelector } from 'react-redux'
import { RootState } from '@/store'

interface Medicine {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  category: string
  description: string
}

interface Customer {
  id: string
  name: string
  phone: string
  email: string
}

interface SaleItem {
  medicine_id: string
  name: string
  price: number
  quantity: number
  total: number
}

const DirectSales: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth)
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedMedicines, setSelectedMedicines] = useState<SaleItem[]>([])
  const [customerId, setCustomerId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  // Patient Picker
  const [patientQuery, setPatientQuery] = useState('')
  const [patientResults, setPatientResults] = useState<Array<{id:string; fullName?:string; email?:string}>>([])

  useEffect(() => {
    loadMedicines()
    loadCustomers()
    if (user && user.role === 'patient') {
      setCustomerId(user.id)
    }
  }, [])

  const loadMedicines = async () => {
    try {
      const response = await api.get('/store/medicines')
      setMedicines(response.data)
    } catch (error) {
      console.error('Error loading medicines:', error)
    }
  }

  const loadCustomers = async () => {
    try {
      const response = await api.get('/patients')
      setCustomers(response.data)
    } catch (error) {
      console.error('Error loading customers:', error)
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
    setCustomerId(id)
    setPatientResults([])
    setPatientQuery('')
  }

  const addMedicineToSale = (medicine: Medicine) => {
    const existingItem = selectedMedicines.find(item => item.medicine_id === medicine.id)
    
    if (existingItem) {
      // Update quantity if already in cart
      const updatedItems = selectedMedicines.map(item =>
        item.medicine_id === medicine.id
          ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
          : item
      )
      setSelectedMedicines(updatedItems)
    } else {
      // Add new item to cart
      const newItem: SaleItem = {
        medicine_id: medicine.id,
        name: medicine.name,
        price: medicine.price,
        quantity: 1,
        total: medicine.price
      }
      setSelectedMedicines([...selectedMedicines, newItem])
    }
  }

  const updateQuantity = (medicineId: string, quantity: number) => {
    if (quantity <= 0) {
      setSelectedMedicines(selectedMedicines.filter(item => item.medicine_id !== medicineId))
      return
    }

    const updatedItems = selectedMedicines.map(item =>
      item.medicine_id === medicineId
        ? { ...item, quantity, total: quantity * item.price }
        : item
    )
    setSelectedMedicines(updatedItems)
  }

  const removeMedicine = (medicineId: string) => {
    setSelectedMedicines(selectedMedicines.filter(item => item.medicine_id !== medicineId))
  }

  const createDirectSale = async () => {
    if (!customerId) {
      alert('Please select a customer')
      return
    }

    if (selectedMedicines.length === 0) {
      alert('Please add medicines to the sale')
      return
    }

    setLoading(true)
    try {
      const total = selectedMedicines.reduce((sum, item) => sum + item.total, 0)
      
      const saleData = {
        customer_id: customerId,
        items: selectedMedicines.map(item => ({
          medicine_id: item.medicine_id,
          quantity: item.quantity
        })),
        total: total,
        payment_method: paymentMethod,
        sale_type: 'direct' // Distinguish from prescription-based sales
      }

      const response = await api.post('/store/direct-sales', saleData)
      
      alert(`Sale completed successfully! Bill ID: ${response.data.bill_id}`)
      
      // Reset form
      setSelectedMedicines([])
      setCustomerId('')
      setPaymentMethod('cash')
      
      // Reload medicines to update stock
      loadMedicines()
      
    } catch (error) {
      console.error('Error creating sale:', error)
      alert('Error creating sale')
    } finally {
      setLoading(false)
    }
  }

  const filteredMedicines = medicines.filter(medicine =>
    medicine.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    medicine.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalAmount = selectedMedicines.reduce((sum, item) => sum + item.total, 0)
  const tax = totalAmount * 0.05 // 5% tax
  const finalTotal = totalAmount + tax

  return (
    <div className="space-y-6">
      {/* Customer Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Customer Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Select Customer</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full border p-2 rounded"
              aria-label="Select customer"
              disabled={user?.role === 'patient'}
            >
              <option value="">Choose a customer...</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} - {customer.phone}
                </option>
              ))}
            </select>
            {user?.role !== 'patient' && (
              <div className="relative mt-3">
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
            )}
          </div>
          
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
        </div>
      </div>

      {/* Medicine Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Select Medicines</h2>
        
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search medicines by name or SKU..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full border p-2 rounded"
            aria-label="Search medicines"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
          {filteredMedicines.map(medicine => (
            <div key={medicine.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
              <h3 className="font-medium text-gray-900">{medicine.name}</h3>
              <p className="text-sm text-gray-600">SKU: {medicine.sku}</p>
              <p className="text-sm text-gray-600">Category: {medicine.category}</p>
              <p className="text-sm text-gray-600">Stock: {medicine.quantity}</p>
              <p className="text-lg font-semibold text-green-600">₹{medicine.price}</p>
              
              <button
                onClick={() => addMedicineToSale(medicine)}
                disabled={medicine.quantity === 0}
                className={`w-full mt-2 px-3 py-1 rounded text-sm ${
                  medicine.quantity === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {medicine.quantity === 0 ? 'Out of Stock' : 'Add to Sale'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Medicines */}
      {selectedMedicines.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Sale Items</h2>
          
          <div className="space-y-4">
            {selectedMedicines.map(item => (
              <div key={item.medicine_id} className="flex justify-between items-center p-4 border rounded-lg">
                <div className="flex-1">
                  <h3 className="font-medium">{item.name}</h3>
                  <p className="text-sm text-gray-600">₹{item.price} per unit</p>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium">Qty:</label>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateQuantity(item.medicine_id, parseInt(e.target.value) || 0)}
                      className="w-16 border p-1 rounded text-center"
                      aria-label={`Quantity for ${item.name}`}
                    />
                  </div>
                  
                  <div className="text-right">
                    <p className="font-medium">₹{item.total.toFixed(2)}</p>
                  </div>
                  
                  <button
                    onClick={() => removeMedicine(item.medicine_id)}
                    className="px-2 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Bill Summary */}
          <div className="mt-6 pt-4 border-t">
            <div className="space-y-2 text-right">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>₹{totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (5%):</span>
                <span>₹{tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-lg font-semibold">
                <span>Total:</span>
                <span>₹{finalTotal.toFixed(2)}</span>
              </div>
            </div>
            
            <div className="mt-4">
              <button
                onClick={createDirectSale}
                disabled={loading || !customerId}
                className="w-full px-6 py-3 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Processing Sale...' : 'Complete Sale'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DirectSales

