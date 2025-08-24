# Pharmacy Store Management System

A comprehensive pharmacy store management system integrated into the Hospital Management System, featuring advanced inventory management, prescription processing, billing, analytics, and compliance tracking.

## 🏥 Features Overview

### 🔹 1. Inventory & Stock Management
- **Add, update, and delete medicines** with comprehensive details
- **Track stock quantity, batch number, expiry date, supplier details**
- **Automatic low stock alerts & expiry alerts**
- **Barcode/QR Code scanning** for medicines
- **Stock movement tracking** with audit trail
- **Category-based organization** of medicines

### 🔹 2. Prescription & Patient Integration
- **Auto-generate medicine list** from doctor's digital prescriptions
- **Patient direct pharmacy requests/orders**
- **Cross-check dispensing** - only valid prescribed medicines
- **AI-based substitute suggestions** (generic alternatives if medicine unavailable)
- **Prescription validation** and processing workflow

### 🔹 3. Billing & Payments
- **Generate bills for patients** (linked with hospital billing system)
- **Support for insurance-based medicine coverage**
- **Multiple payment modes** (Cash, UPI, Card, Wallets)
- **Daily/Monthly sales reports**
- **Tax calculation and patient payable amounts**
- **Payment status tracking**

### 🔹 4. Supplier & Purchase Management
- **Maintain list of medicine suppliers/vendors**
- **Auto-create purchase orders** when stock is low
- **Supplier performance tracking** (on-time delivery, cost, quality)
- **Purchase order management** with status tracking
- **Supplier ratings and contact information**

### 🔹 5. AI & Analytics Features
- **Demand prediction** → forecast which medicines will be needed more
- **Price trend analysis**
- **Waste reduction analytics** → track expiry losses and minimize them
- **Stock optimization recommendations**
- **Seasonal disease pattern analysis**

### 🔹 6. Compliance & Safety
- **Maintain database of controlled substances** (Schedule H / narcotics)
- **Regulatory reports** for audit purposes
- **Patient record linkage** to avoid over-dispensing medicines
- **Controlled substance dispensing tracking**
- **Compliance status monitoring**

### 🔹 7. User Roles & Access Control
- **Pharmacist login** (dispensing + billing)
- **Store Manager login** (inventory + supplier mgmt.)
- **Admin login** (full control, reports, analytics)

### 🔹 8. Online/Remote Services (Future Scope)
- **Patients can order medicines online** (within hospital ecosystem)
- **Delivery tracking** for medicines inside hospital campus
- **Integration with telemedicine**

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Python (v3.8 or higher)
- MongoDB
- Required dependencies (see package.json and requirements.txt)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd HospitalManagementSystem
   ```

2. **Backend Setup**
   ```bash
   cd backend
   pip install -r requirements.txt
   python app.py
   ```

3. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

4. **Database Setup**
   - Ensure MongoDB is running
   - The system will automatically create required collections

## 📊 API Endpoints

### Inventory Management
- `POST /api/store/medicines` - Add new medicine
- `GET /api/store/medicines` - List all medicines
- `PUT /api/store/medicines/<id>` - Update medicine
- `DELETE /api/store/medicines/<id>` - Delete medicine
- `GET /api/store/medicines/barcode/<barcode>` - Get medicine by barcode
- `GET /api/store/medicines/qr/<qr_code>` - Get medicine by QR code

### Prescription Processing
- `POST /api/store/prescriptions/process` - Process prescription
- `POST /api/store/orders/create` - Create medicine order

### Billing & Payments
- `POST /api/store/billing/create` - Create bill
- `GET /api/store/billing/reports` - Get billing reports

### Supplier Management
- `POST /api/store/suppliers` - Add supplier
- `GET /api/store/suppliers` - List suppliers
- `POST /api/store/purchase-orders` - Create purchase order
- `GET /api/store/purchase-orders` - List purchase orders

### Analytics
- `GET /api/store/analytics/demand-prediction` - Get demand predictions
- `GET /api/store/analytics/expiry-alerts` - Get expiry alerts
- `GET /api/store/analytics/low-stock-alerts` - Get low stock alerts

### Compliance
- `GET /api/store/compliance/controlled-substances` - Get controlled substances
- `GET /api/store/compliance/patient-dispensing-history` - Get patient history

### Dashboard
- `GET /api/store/dashboard/stats` - Get dashboard statistics

## 🎯 Key Components

### Frontend Components
1. **StoreDashboard** - Main pharmacy dashboard with tabbed interface
2. **PrescriptionProcessor** - Process prescriptions and create orders
3. **BillingSystem** - Handle billing and payment processing
4. **AnalyticsDashboard** - AI-powered analytics and insights
5. **ComplianceTracker** - Compliance monitoring and reporting

### Backend Features
1. **Enhanced Store Routes** - Comprehensive API endpoints
2. **Stock Movement Tracking** - Audit trail for all stock changes
3. **AI Analytics** - Demand prediction and trend analysis
4. **Compliance Monitoring** - Controlled substance tracking
5. **Barcode/QR Integration** - Scanning capabilities

## 🔐 Security Features

- **Role-based access control** for different user types
- **JWT authentication** for secure API access
- **Controlled substance tracking** with enhanced security
- **Audit trails** for all critical operations
- **Data validation** and sanitization

## 📈 Analytics & Reporting

### Demand Prediction
- Historical sales analysis
- Seasonal pattern recognition
- Stock optimization recommendations
- Predictive ordering suggestions

### Compliance Reports
- Monthly controlled substances reports
- Audit trail reports
- Patient dispensing history
- Regulatory compliance summaries

### Business Intelligence
- Sales analytics
- Inventory turnover rates
- Supplier performance metrics
- Waste reduction tracking

## 🛡️ Compliance Features

### Controlled Substances
- Schedule H medicine tracking
- Narcotic substance monitoring
- Dispensing frequency analysis
- Regulatory reporting

### Patient Safety
- Over-dispensing prevention
- Drug interaction warnings
- Patient history tracking
- Prescription validation

## 🔮 Future Enhancements

### Planned Features
1. **Mobile App Integration** - Patient mobile ordering
2. **Advanced AI** - More sophisticated demand prediction
3. **IoT Integration** - Smart inventory tracking
4. **Blockchain** - Secure medicine tracking
5. **Telemedicine Integration** - Remote prescription processing

### Scalability
- Microservices architecture
- Cloud deployment support
- Multi-branch pharmacy support
- API rate limiting and caching

## 🐛 Troubleshooting

### Common Issues
1. **Database Connection** - Ensure MongoDB is running
2. **CORS Issues** - Check frontend-backend configuration
3. **Authentication** - Verify JWT token configuration
4. **File Permissions** - Ensure proper file access rights

### Support
- Check the main README.md for general setup instructions
- Review API documentation for endpoint details
- Contact system administrator for access issues

## 📝 License

This project is part of the Hospital Management System and follows the same licensing terms.

---

**Note**: This pharmacy store management system is designed to integrate seamlessly with the existing hospital management infrastructure while providing comprehensive pharmacy-specific functionality.
