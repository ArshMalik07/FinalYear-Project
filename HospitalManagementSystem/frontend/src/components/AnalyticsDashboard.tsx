import React, { useState, useEffect } from 'react'
import { api } from '@/api/client'

interface DemandPrediction {
  medicine_id: string
  medicine_name: string
  current_stock: number
  predicted_demand: number
  stock_status: string
}

interface ExpiryAlert {
  medicine_id: string
  medicine_name: string
  batch_number: string
  quantity: number
  expiry_date: string
  days_to_expiry: number
  severity: string
}

interface LowStockAlert {
  medicine_id: string
  medicine_name: string
  current_quantity: number
  min_stock_level: number
  shortage: number
  severity: string
}

const AnalyticsDashboard: React.FC = () => {
  const [demandPredictions, setDemandPredictions] = useState<DemandPrediction[]>([])
  const [expiryAlerts, setExpiryAlerts] = useState<ExpiryAlert[]>([])
  const [lowStockAlerts, setLowStockAlerts] = useState<LowStockAlert[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('demand')

  useEffect(() => {
    loadAnalytics()
  }, [])

  const loadAnalytics = async () => {
    setLoading(true)
    try {
      const [demandRes, expiryRes, lowStockRes] = await Promise.all([
        api.get('/store/analytics/demand-prediction'),
        api.get('/store/analytics/expiry-alerts'),
        api.get('/store/analytics/low-stock-alerts')
      ])
      
      setDemandPredictions(demandRes.data)
      setExpiryAlerts(expiryRes.data)
      setLowStockAlerts(lowStockRes.data)
    } catch (error) {
      console.error('Error loading analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'text-red-600 bg-red-50 border-red-200'
      case 'Warning': return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'Low': return 'text-red-600 bg-red-50 border-red-200'
      case 'Adequate': return 'text-green-600 bg-green-50 border-green-200'
      default: return 'text-blue-600 bg-blue-50 border-blue-200'
    }
  }

  const getStockStatusColor = (status: string) => {
    switch (status) {
      case 'Low': return 'bg-red-100 text-red-800'
      case 'Adequate': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (loading) {
    return <div className="flex justify-center items-center h-64">Loading analytics...</div>
  }

  return (
    <div className="space-y-6">
      {/* Analytics Navigation */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'demand', name: 'Demand Prediction', icon: '📈' },
              { id: 'expiry', name: 'Expiry Alerts', icon: '⏰' },
              { id: 'stock', name: 'Low Stock Alerts', icon: '⚠️' }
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

      {/* Demand Prediction Tab */}
      {activeTab === 'demand' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">AI Demand Prediction</h2>
            <p className="text-gray-600 mb-4">
              Based on historical sales data, our AI predicts future demand for medicines to help optimize inventory levels.
            </p>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Medicine</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Current Stock</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Predicted Demand</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {demandPredictions.map(prediction => (
                    <tr key={prediction.medicine_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-medium text-gray-900">{prediction.medicine_name}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{prediction.current_stock}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{prediction.predicted_demand.toFixed(0)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStockStatusColor(prediction.stock_status)}`}>
                          {prediction.stock_status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {prediction.stock_status === 'Low' ? (
                          <span className="text-red-600 font-medium">Order more stock</span>
                        ) : (
                          <span className="text-green-600 font-medium">Stock adequate</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {demandPredictions.length === 0 && (
              <p className="text-gray-500 text-center py-8">No demand prediction data available</p>
            )}
          </div>
        </div>
      )}

      {/* Expiry Alerts Tab */}
      {activeTab === 'expiry' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Expiry Alerts</h2>
            <p className="text-gray-600 mb-4">
              Medicines expiring within the next 30 days. Take action to minimize waste and financial loss.
            </p>
            
            <div className="grid gap-4">
              {expiryAlerts.map(alert => (
                <div key={alert.medicine_id} className={`p-4 rounded-lg border ${getSeverityColor(alert.severity)}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{alert.medicine_name}</h3>
                      <p className="text-sm mt-1">Batch: {alert.batch_number}</p>
                      <p className="text-sm">Quantity: {alert.quantity} units</p>
                      <p className="text-sm">Expiry Date: {alert.expiry_date}</p>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <p className="text-sm mt-1 font-medium">
                        {alert.days_to_expiry} days left
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-sm">
                      {alert.severity === 'Critical' && '⚠️ Immediate action required - consider discounting or returning to supplier'}
                      {alert.severity === 'Warning' && '⚠️ Plan for disposal or special promotions'}
                      {alert.severity === 'Info' && '📋 Monitor closely and plan accordingly'}
                    </p>
                  </div>
                </div>
              ))}
              
              {expiryAlerts.length === 0 && (
                <p className="text-gray-500 text-center py-8">No medicines expiring soon</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Low Stock Alerts Tab */}
      {activeTab === 'stock' && (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Low Stock Alerts</h2>
            <p className="text-gray-600 mb-4">
              Medicines with stock levels below minimum threshold. Create purchase orders to replenish inventory.
            </p>
            
            <div className="grid gap-4">
              {lowStockAlerts.map(alert => (
                <div key={alert.medicine_id} className={`p-4 rounded-lg border ${getSeverityColor(alert.severity)}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{alert.medicine_name}</h3>
                      <p className="text-sm mt-1">Current Stock: {alert.current_quantity} units</p>
                      <p className="text-sm">Minimum Level: {alert.min_stock_level} units</p>
                      <p className="text-sm">Shortage: {alert.shortage} units</p>
                    </div>
                    <div className="text-right">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <p className="text-sm mt-1 font-medium">
                        {alert.shortage} units needed
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <p className="text-sm">
                      {alert.severity === 'Critical' && '🚨 Out of stock - urgent reorder required'}
                      {alert.severity === 'Warning' && '⚠️ Stock running low - create purchase order'}
                    </p>
                  </div>
                </div>
              ))}
              
              {lowStockAlerts.length === 0 && (
                <p className="text-gray-500 text-center py-8">All medicines have adequate stock levels</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Analytics Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <span className="text-2xl">📈</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Demand Predictions</p>
              <p className="text-2xl font-semibold text-gray-900">{demandPredictions.length}</p>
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
              <p className="text-2xl font-semibold text-gray-900">{expiryAlerts.length}</p>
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
              <p className="text-2xl font-semibold text-gray-900">{lowStockAlerts.length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AnalyticsDashboard
