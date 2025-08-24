import React, { useState, useEffect } from 'react'
import { api } from '@/api/client'

interface Prescription {
  id: string
  patient_id: string
  doctor_id: string
  medicines: Array<{
    name: string
    quantity: number
    dosage: string
  }>
  created_at: string
}

interface AvailableMedicine {
  medicine_id: string
  name: string
  price: number
  quantity: number
  available_quantity: number
}

interface Alternative {
  original: string
  alternative: string
  price: number
  available_quantity: number
}

const PrescriptionProcessor: React.FC = () => {
  const [prescriptionId, setPrescriptionId] = useState('')
  const [prescription, setPrescription] = useState<Prescription | null>(null)
  const [availableMedicines, setAvailableMedicines] = useState<AvailableMedicine[]>([])
  const [unavailableMedicines, setUnavailableMedicines] = useState<string[]>([])
  const [alternatives, setAlternatives] = useState<Alternative[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedMedicines, setSelectedMedicines] = useState<Record<string, number>>({})
  const [orderTotal, setOrderTotal] = useState(0)

  const processPrescription = async () => {
    if (!prescriptionId) {
      alert('Please enter a prescription ID')
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/store/prescriptions/process', {
        prescription_id: prescriptionId
      })
      
      setAvailableMedicines(response.data.available_medicines)
      setUnavailableMedicines(response.data.unavailable_medicines)
      setAlternatives(response.data.alternatives)
      
      // Initialize selected medicines
      const initialSelection: Record<string, number> = {}
      response.data.available_medicines.forEach((med: AvailableMedicine) => {
        initialSelection[med.medicine_id] = med.quantity
      })
      setSelectedMedicines(initialSelection)
      
      // Calculate initial total
      const total = response.data.available_medicines.reduce((sum: number, med: AvailableMedicine) => {
        return sum + (med.price * med.quantity)
      }, 0)
      setOrderTotal(total)
      
    } catch (error) {
      console.error('Error processing prescription:', error)
      alert('Error processing prescription')
    } finally {
      setLoading(false)
    }
  }

  const updateQuantity = (medicineId: string, quantity: number) => {
    const medicine = availableMedicines.find(m => m.medicine_id === medicineId)
    if (!medicine) return

    const newQuantity = Math.min(Math.max(0, quantity), medicine.available_quantity)
    setSelectedMedicines(prev => ({
      ...prev,
      [medicineId]: newQuantity
    }))

    // Recalculate total
    const newTotal = availableMedicines.reduce((sum, med) => {
      const qty = med.medicine_id === medicineId ? newQuantity : (selectedMedicines[med.medicine_id] || 0)
      return sum + (med.price * qty)
    }, 0)
    setOrderTotal(newTotal)
  }

  const createOrder = async () => {
    const selectedItems = availableMedicines
      .filter(med => selectedMedicines[med.medicine_id] > 0)
      .map(med => ({
        medicine_id: med.medicine_id,
        quantity: selectedMedicines[med.medicine_id]
      }))

    if (selectedItems.length === 0) {
      alert('Please select at least one medicine')
      return
    }

    try {
      const response = await api.post('/store/orders/create', {
        patient_id: prescription?.patient_id,
        prescription_id: prescriptionId,
        medicines: selectedItems
      })
      
      alert(`Order created successfully! Order ID: ${response.data.order_id}`)
      // Reset form
      setPrescriptionId('')
      setPrescription(null)
      setAvailableMedicines([])
      setUnavailableMedicines([])
      setAlternatives([])
      setSelectedMedicines({})
      setOrderTotal(0)
      
    } catch (error) {
      console.error('Error creating order:', error)
      alert('Error creating order')
    }
  }

  return (
    <div className="space-y-6">
      {/* Prescription Input */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold mb-4">Process Prescription</h2>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Enter Prescription ID"
            value={prescriptionId}
            onChange={(e) => setPrescriptionId(e.target.value)}
            className="flex-1 border p-2 rounded"
          />
          <button
            onClick={processPrescription}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Process'}
          </button>
        </div>
      </div>

      {/* Available Medicines */}
      {availableMedicines.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Available Medicines</h3>
          <div className="space-y-4">
            {availableMedicines.map((medicine) => (
              <div key={medicine.medicine_id} className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <h4 className="font-medium">{medicine.name}</h4>
                    <p className="text-sm text-gray-600">Price: ₹{medicine.price}</p>
                    <p className="text-sm text-gray-600">Available: {medicine.available_quantity}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-sm font-medium">Quantity:</label>
                                         <input
                       type="number"
                       min="0"
                       max={medicine.available_quantity}
                       value={selectedMedicines[medicine.medicine_id] || 0}
                       onChange={(e) => updateQuantity(medicine.medicine_id, parseInt(e.target.value) || 0)}
                       className="w-20 border p-1 rounded text-center"
                       aria-label={`Quantity for ${medicine.name}`}
                     />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">
                    Subtotal: ₹{(medicine.price * (selectedMedicines[medicine.medicine_id] || 0)).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 pt-4 border-t">
            <div className="flex justify-between items-center">
              <h4 className="text-lg font-semibold">Total: ₹{orderTotal.toFixed(2)}</h4>
              <button
                onClick={createOrder}
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Create Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unavailable Medicines */}
      {unavailableMedicines.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 text-red-600">Unavailable Medicines</h3>
          <div className="space-y-2">
            {unavailableMedicines.map((medicine, index) => (
              <div key={index} className="p-3 bg-red-50 border border-red-200 rounded">
                <p className="font-medium text-red-800">{medicine}</p>
                <p className="text-sm text-red-600">Currently out of stock</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Alternative Suggestions */}
      {alternatives.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 text-blue-600">Alternative Suggestions</h3>
          <div className="space-y-4">
            {alternatives.map((alt, index) => (
              <div key={index} className="border rounded-lg p-4 bg-blue-50">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-blue-800">Instead of: {alt.original}</p>
                    <p className="text-sm text-blue-600">Try: {alt.alternative}</p>
                    <p className="text-sm text-blue-600">Price: ₹{alt.price}</p>
                    <p className="text-sm text-blue-600">Available: {alt.available_quantity}</p>
                  </div>
                  <button className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                    Add to Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default PrescriptionProcessor
