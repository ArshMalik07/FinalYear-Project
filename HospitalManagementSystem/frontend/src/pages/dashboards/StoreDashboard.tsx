import React, { useEffect, useState } from 'react'
import { api } from '@/api/client'
import PrescriptionProcessor from '@/components/PrescriptionProcessor'
import BillingSystem from '@/components/BillingSystem'
import AnalyticsDashboard from '@/components/AnalyticsDashboard'
import ComplianceTracker from '@/components/ComplianceTracker'
import DirectSales from '@/components/DirectSales'

interface Medicine {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  expiry: string
  batch_number: string
  supplier_name: string
  category: string
  is_controlled: boolean
  min_stock_level: number
  barcode: string
  qr_code: string
}

interface Supplier {
  id: string
  name: string
  contact_person: string
  phone: string
  email: string
  rating: number
}

interface DashboardStats {
  total_medicines: number
  low_stock_count: number
  expiring_count: number
  today_sales: number
  today_bills: number
  pending_orders: number
  total_suppliers: number
}

interface Alert {
  medicine_id: string
  medicine_name: string
  severity: string
  days_to_expiry?: number
  shortage?: number
}

const StoreDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(false)
  
  // Form states
  const [medicineForm, setMedicineForm] = useState({
    name: '', sku: '', price: '0', quantity: '0', expiry: '', 
    batch_number: '', supplier_id: '', category: 'General',
    description: '', is_controlled: false, min_stock_level: '10',
    barcode: '', qr_code: ''
  })
  
  const [supplierForm, setSupplierForm] = useState({
    name: '', contact_person: '', phone: '', email: '', 
    address: '', gst_number: '', rating: '0'
  })

  const loadDashboard = async () => {
    setLoading(true)
    try {
      const [statsRes, medicinesRes, suppliersRes, alertsRes] = await Promise.all([
        api.get('/store/dashboard/stats'),
        api.get('/store/medicines'),
        api.get('/store/suppliers'),
        api.get('/store/analytics/expiry-alerts')
      ])
      
      setStats(statsRes.data)
      setMedicines(medicinesRes.data)
      setSuppliers(suppliersRes.data)
      setAlerts(alertsRes.data)
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const addMedicine = async () => {
    if (!medicineForm.supplier_id) {
      alert('Please select a supplier')
      return
    }
    
    try {
      const payload = {
        ...medicineForm,
        price: parseFloat(medicineForm.price),
        quantity: parseInt(medicineForm.quantity),
        min_stock_level: parseInt(medicineForm.min_stock_level),
        is_controlled: medicineForm.is_controlled
      }
      await api.post('/store/medicines', payload)
      setMedicineForm({
        name: '', sku: '', price: '0', quantity: '0', expiry: '', 
        batch_number: '', supplier_id: '', category: 'General',
        description: '', is_controlled: false, min_stock_level: '10',
        barcode: '', qr_code: ''
      })
      loadDashboard()
    } catch (error) {
      console.error('Error adding medicine:', error)
    }
  }

  const addSupplier = async () => {
    try {
      const payload = {
        ...supplierForm,
        rating: parseFloat(supplierForm.rating)
      }
      await api.post('/store/suppliers', payload)
      setSupplierForm({
        name: '', contact_person: '', phone: '', email: '', 
        address: '', gst_number: '', rating: '0'
      })
      loadDashboard()
    } catch (error) {
      console.error('Error adding supplier:', error)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'text-red-600 bg-red-50'
      case 'Warning': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-blue-600 bg-blue-50'
    }
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading...</div>
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-2">Pharmacy Store Management</h1>
        <p className="text-gray-600">Comprehensive pharmacy inventory and billing system</p>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
                              {[
                    { id: 'dashboard', name: 'Dashboard', icon: '📊' },
                    { id: 'inventory', name: 'Inventory', icon: '💊' },
                    { id: 'suppliers', name: 'Suppliers', icon: '🏢' },
                    { id: 'prescriptions', name: 'Prescriptions', icon: '📋' },
                    { id: 'direct-sales', name: 'Direct Sales', icon: '🛒' },
                    { id: 'billing', name: 'Billing', icon: '💰' },
                    { id: 'analytics', name: 'Analytics', icon: '📈' },
                    { id: 'compliance', name: 'Compliance', icon: '🛡️' }
                  ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span className="mr-2">{tab.icon}</span>
                {tab.name}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Dashboard Tab */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                  <span className="text-2xl">💊</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Total Medicines</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats?.total_medicines || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-red-100 text-red-600">
                  <span className="text-2xl">⚠️</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Low Stock</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats?.low_stock_count || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
                  <span className="text-2xl">⏰</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Expiring Soon</p>
                  <p className="text-2xl font-semibold text-gray-900">{stats?.expiring_count || 0}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center">
                <div className="p-3 rounded-full bg-green-100 text-green-600">
                  <span className="text-2xl">💰</span>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Today's Sales</p>
                  <p className="text-2xl font-semibold text-gray-900">₹{stats?.today_sales || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Recent Alerts</h2>
            <div className="space-y-3">
              {alerts.slice(0, 5).map((alert, index) => (
                <div key={index} className={`p-3 rounded-lg ${getSeverityColor(alert.severity)}`}>
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{alert.medicine_name}</span>
                    <span className="text-sm font-semibold">{alert.severity}</span>
                  </div>
                  {alert.days_to_expiry !== undefined && (
                    <p className="text-sm mt-1">Expires in {alert.days_to_expiry} days</p>
                  )}
                  {alert.shortage !== undefined && (
                    <p className="text-sm mt-1">Shortage: {alert.shortage} units</p>
                  )}
                </div>
              ))}
              {alerts.length === 0 && (
                <p className="text-gray-500 text-center py-4">No alerts at the moment</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Inventory Tab */}
      {activeTab === 'inventory' && (
        <div className="space-y-6">
          {/* Add Medicine Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Add New Medicine</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <input
                className="border p-2 rounded"
                placeholder="Medicine Name"
                value={medicineForm.name}
                onChange={e => setMedicineForm({ ...medicineForm, name: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="SKU"
                value={medicineForm.sku}
                onChange={e => setMedicineForm({ ...medicineForm, sku: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Price"
                type="number"
                value={medicineForm.price}
                onChange={e => setMedicineForm({ ...medicineForm, price: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Quantity"
                type="number"
                value={medicineForm.quantity}
                onChange={e => setMedicineForm({ ...medicineForm, quantity: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Expiry Date (YYYY-MM-DD)"
                value={medicineForm.expiry}
                onChange={e => setMedicineForm({ ...medicineForm, expiry: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Batch Number"
                value={medicineForm.batch_number}
                onChange={e => setMedicineForm({ ...medicineForm, batch_number: e.target.value })}
              />
              <select
                className="border p-2 rounded"
                value={medicineForm.supplier_id}
                onChange={e => setMedicineForm({ ...medicineForm, supplier_id: e.target.value })}
                aria-label="Select supplier"
              >
                <option value="">Select Supplier</option>
                {suppliers.map(supplier => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
              <input
                className="border p-2 rounded"
                placeholder="Category"
                value={medicineForm.category}
                onChange={e => setMedicineForm({ ...medicineForm, category: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Min Stock Level"
                type="number"
                value={medicineForm.min_stock_level}
                onChange={e => setMedicineForm({ ...medicineForm, min_stock_level: e.target.value })}
              />
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="controlled"
                  checked={medicineForm.is_controlled}
                  onChange={e => setMedicineForm({ ...medicineForm, is_controlled: e.target.checked })}
                />
                <label htmlFor="controlled">Controlled Substance</label>
              </div>
            </div>
            <button
              onClick={addMedicine}
              className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
            >
              Add Medicine
            </button>
          </div>

          {/* Medicine List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Inventory</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Supplier</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {medicines.map(medicine => (
                    <tr key={medicine.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div>
                          <div className="font-medium text-gray-900">{medicine.name}</div>
                          <div className="text-sm text-gray-500">{medicine.category}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{medicine.sku}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          medicine.quantity <= medicine.min_stock_level
                            ? 'bg-red-100 text-red-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {medicine.quantity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">₹{medicine.price}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{medicine.expiry}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{medicine.supplier_name}</td>
                      <td className="px-6 py-4">
                        {medicine.is_controlled && (
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                            Controlled
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Suppliers Tab */}
      {activeTab === 'suppliers' && (
        <div className="space-y-6">
          {/* Add Supplier Form */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Add New Supplier</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                className="border p-2 rounded"
                placeholder="Supplier Name"
                value={supplierForm.name}
                onChange={e => setSupplierForm({ ...supplierForm, name: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Contact Person"
                value={supplierForm.contact_person}
                onChange={e => setSupplierForm({ ...supplierForm, contact_person: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Phone"
                value={supplierForm.phone}
                onChange={e => setSupplierForm({ ...supplierForm, phone: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Email"
                type="email"
                value={supplierForm.email}
                onChange={e => setSupplierForm({ ...supplierForm, email: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="Address"
                value={supplierForm.address}
                onChange={e => setSupplierForm({ ...supplierForm, address: e.target.value })}
              />
              <input
                className="border p-2 rounded"
                placeholder="GST Number"
                value={supplierForm.gst_number}
                onChange={e => setSupplierForm({ ...supplierForm, gst_number: e.target.value })}
              />
            </div>
            <button
              onClick={addSupplier}
              className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
            >
              Add Supplier
            </button>
          </div>

          {/* Suppliers List */}
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b">
              <h2 className="text-lg font-semibold">Suppliers</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {suppliers.map(supplier => (
                    <tr key={supplier.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-medium text-gray-900">{supplier.name}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{supplier.contact_person}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{supplier.phone}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{supplier.email}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center">
                          <span className="text-sm text-gray-900">{supplier.rating}/5</span>
                          <div className="ml-2 flex">
                            {[1, 2, 3, 4, 5].map(star => (
                              <span key={star} className="text-yellow-400">
                                {star <= supplier.rating ? '★' : '☆'}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Prescriptions Tab */}
      {activeTab === 'prescriptions' && (
        <PrescriptionProcessor />
      )}

      {/* Direct Sales Tab */}
      {activeTab === 'direct-sales' && (
        <DirectSales />
      )}

      {/* Billing Tab */}
      {activeTab === 'billing' && (
        <BillingSystem />
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <AnalyticsDashboard />
      )}

      {/* Compliance Tab */}
      {activeTab === 'compliance' && (
        <ComplianceTracker />
      )}
    </div>
  )
}

export default StoreDashboard 