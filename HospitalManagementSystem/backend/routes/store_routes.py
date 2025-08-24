from flask import Blueprint, request, jsonify, current_app
from utils import role_required, to_object_id
from datetime import datetime, timedelta
from bson import ObjectId

store_bp = Blueprint("store", __name__)

# ==================== INVENTORY & STOCK MANAGEMENT ====================

@store_bp.post("/medicines")
@role_required(["store", "admin"]) 
def add_medicine():
    data = request.get_json(force=True)
    required = ["name", "sku", "price", "quantity", "expiry", "batch_number", "supplier_id"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400

    db = current_app.db
    
    # Check if medicine already exists
    existing = db["medicines"].find_one({"sku": data["sku"]})
    if existing:
        return jsonify({"message": "Medicine with this SKU already exists"}), 400

    med = {
        "name": data["name"],
        "sku": data["sku"],
        "price": float(data["price"]),
        "quantity": int(data["quantity"]),
        "expiry": data["expiry"],
        "batch_number": data["batch_number"],
        "supplier_id": to_object_id(data["supplier_id"]),
        "category": data.get("category", "General"),
        "description": data.get("description", ""),
        "is_controlled": data.get("is_controlled", False),
        "schedule_type": data.get("schedule_type", ""),
        "min_stock_level": data.get("min_stock_level", 10),
        "barcode": data.get("barcode", ""),
        "qr_code": data.get("qr_code", ""),
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
    }
    
    result = db["medicines"].insert_one(med)
    return jsonify({"message": "Medicine added", "id": str(result.inserted_id)}), 201

@store_bp.get("/medicines")
@role_required(["store", "admin", "doctor"]) 
def list_medicines():
    db = current_app.db
    query = {}
    
    # Filter by category if provided
    category = request.args.get("category")
    if category:
        query["category"] = category
    
    # Filter by stock level
    low_stock = request.args.get("low_stock")
    if low_stock == "true":
        query["$expr"] = {"$lte": ["$quantity", "$min_stock_level"]}
    
    # Filter by expiry
    expiring_soon = request.args.get("expiring_soon")
    if expiring_soon == "true":
        thirty_days_from_now = (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d")
        query["expiry"] = {"$lte": thirty_days_from_now}
    
    items = list(db["medicines"].find(query).sort("name", 1))
    for item in items:
        item["id"] = str(item.pop("_id"))
        # Add supplier info
        if "supplier_id" in item:
            supplier = db["suppliers"].find_one({"_id": item["supplier_id"]})
            item["supplier_name"] = supplier["name"] if supplier else "Unknown"
    
    return jsonify(items)

@store_bp.put("/medicines/<medicine_id>")
@role_required(["store", "admin"]) 
def update_medicine(medicine_id: str):
    db = current_app.db
    payload = request.get_json(force=True)
    payload["updatedAt"] = datetime.utcnow()
    
    # Update quantity and track stock movement
    if "quantity" in payload:
        old_med = db["medicines"].find_one({"_id": to_object_id(medicine_id)})
        if old_med:
            quantity_change = payload["quantity"] - old_med["quantity"]
            if quantity_change != 0:
                stock_movement = {
                    "medicine_id": to_object_id(medicine_id),
                    "quantity_change": quantity_change,
                    "previous_quantity": old_med["quantity"],
                    "new_quantity": payload["quantity"],
                    "reason": payload.get("reason", "Manual update"),
                    "timestamp": datetime.utcnow(),
                    "user_id": request.user_id
                }
                db["stock_movements"].insert_one(stock_movement)
    
    db["medicines"].update_one({"_id": to_object_id(medicine_id)}, {"$set": payload})
    return jsonify({"message": "Medicine updated"})

@store_bp.delete("/medicines/<medicine_id>")
@role_required(["store", "admin"]) 
def delete_medicine(medicine_id: str):
    db = current_app.db
    db["medicines"].delete_one({"_id": to_object_id(medicine_id)})
    return jsonify({"message": "Medicine deleted"})

@store_bp.get("/medicines/<medicine_id>")
@role_required(["store", "admin", "doctor"]) 
def get_medicine(medicine_id: str):
    db = current_app.db
    medicine = db["medicines"].find_one({"_id": to_object_id(medicine_id)})
    if not medicine:
        return jsonify({"message": "Medicine not found"}), 404
    
    medicine["id"] = str(medicine.pop("_id"))
    return jsonify(medicine)

# ==================== PRESCRIPTION & PATIENT INTEGRATION ====================

@store_bp.post("/prescriptions/process")
@role_required(["store", "admin"]) 
def process_prescription():
    data = request.get_json(force=True)
    prescription_id = data.get("prescription_id")
    
    if not prescription_id:
        return jsonify({"message": "Prescription ID required"}), 400
    
    db = current_app.db
    
    # Get prescription details
    prescription = db["prescriptions"].find_one({"_id": to_object_id(prescription_id)})
    if not prescription:
        return jsonify({"message": "Prescription not found"}), 404
    
    # Extract medicines from prescription
    medicines_list = []
    unavailable_medicines = []
    alternatives_suggested = []
    
    for med in prescription.get("medicines", []):
        medicine_name = med.get("name", "").lower()
        
        # Find exact match
        exact_match = db["medicines"].find_one({
            "name": {"$regex": medicine_name, "$options": "i"},
            "quantity": {"$gt": 0}
        })
        
        if exact_match:
            medicines_list.append({
                "medicine_id": str(exact_match["_id"]),
                "name": exact_match["name"],
                "price": exact_match["price"],
                "quantity": med.get("quantity", 1),
                "available_quantity": exact_match["quantity"]
            })
        else:
            unavailable_medicines.append(med.get("name"))
            
            # Suggest alternatives
            alternatives = db["medicines"].find({
                "name": {"$regex": medicine_name.split()[0], "$options": "i"},
                "quantity": {"$gt": 0}
            }).limit(3)
            
            for alt in alternatives:
                alternatives_suggested.append({
                    "original": med.get("name"),
                    "alternative": alt["name"],
                    "price": alt["price"],
                    "available_quantity": alt["quantity"]
                })
    
    return jsonify({
        "prescription_id": prescription_id,
        "patient_id": str(prescription.get("patient_id")),
        "doctor_id": str(prescription.get("doctor_id")),
        "available_medicines": medicines_list,
        "unavailable_medicines": unavailable_medicines,
        "alternatives": alternatives_suggested
    })

@store_bp.post("/orders/create")
@role_required(["store", "admin"]) 
def create_medicine_order():
    data = request.get_json(force=True)
    required = ["patient_id", "medicines", "prescription_id"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400
    
    db = current_app.db
    
    # Validate prescription
    prescription = db["prescriptions"].find_one({"_id": to_object_id(data["prescription_id"])})
    if not prescription:
        return jsonify({"message": "Invalid prescription"}), 400
    
    # Calculate total and validate stock
    total = 0.0
    order_items = []
    
    for item in data["medicines"]:
        medicine = db["medicines"].find_one({"_id": to_object_id(item["medicine_id"])})
        if not medicine:
            return jsonify({"message": f"Medicine {item['medicine_id']} not found"}), 400
        
        if medicine["quantity"] < item["quantity"]:
            return jsonify({"message": f"Insufficient stock for {medicine['name']}"}), 400
        
        item_total = medicine["price"] * item["quantity"]
        total += item_total
        
        order_items.append({
            "medicine_id": to_object_id(item["medicine_id"]),
            "name": medicine["name"],
            "price": medicine["price"],
            "quantity": item["quantity"],
            "total": item_total
        })
    
    # Create order
    order = {
        "patient_id": to_object_id(data["patient_id"]),
        "prescription_id": to_object_id(data["prescription_id"]),
        "items": order_items,
        "total": round(total, 2),
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = db["medicine_orders"].insert_one(order)
    return jsonify({
        "message": "Order created",
        "order_id": str(result.inserted_id),
        "total": order["total"]
    }), 201

# ==================== BILLING & PAYMENTS ====================

@store_bp.post("/billing/create")
@role_required(["store", "admin"]) 
def create_bill():
    data = request.get_json(force=True)
    required = ["order_id", "payment_method"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400

    db = current_app.db
    
    # Get order details
    order = db["medicine_orders"].find_one({"_id": to_object_id(data["order_id"])})
    if not order:
        return jsonify({"message": "Order not found"}), 404
    
    if order["status"] != "pending":
        return jsonify({"message": "Order already processed"}), 400
    
    # Update stock quantities
    for item in order["items"]:
        db["medicines"].update_one(
            {"_id": item["medicine_id"]},
            {"$inc": {"quantity": -item["quantity"]}}
        )
        
        # Record stock movement
        stock_movement = {
            "medicine_id": item["medicine_id"],
            "quantity_change": -item["quantity"],
            "reason": "Sale",
            "order_id": to_object_id(data["order_id"]),
            "timestamp": datetime.utcnow(),
            "user_id": request.user_id
        }
        db["stock_movements"].insert_one(stock_movement)
    
    # Create bill
    bill = {
        "order_id": to_object_id(data["order_id"]),
        "patient_id": order["patient_id"],
        "prescription_id": order["prescription_id"],
        "items": order["items"],
        "subtotal": order["total"],
        "tax": round(order["total"] * 0.05, 2),  # 5% tax
        "total": round(order["total"] * 1.05, 2),
        "payment_method": data["payment_method"],
        "payment_status": "completed",
        "insurance_coverage": data.get("insurance_coverage", 0),
        "patient_payable": round(order["total"] * 1.05 - data.get("insurance_coverage", 0), 2),
        "created_at": datetime.utcnow()
    }
    
    bill_result = db["bills"].insert_one(bill)
    
    # Update order status
    db["medicine_orders"].update_one(
        {"_id": to_object_id(data["order_id"])},
        {"$set": {"status": "completed", "payment_status": "completed", "updated_at": datetime.utcnow()}}
    )
    
    return jsonify({
        "message": "Bill generated",
        "bill_id": str(bill_result.inserted_id),
        "total": bill["total"],
        "patient_payable": bill["patient_payable"]
    }), 201

@store_bp.get("/billing/reports")
@role_required(["store", "admin"]) 
def get_billing_reports():
    db = current_app.db
    
    # Get date range
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")
    
    query = {}
    if start_date and end_date:
        query["created_at"] = {
            "$gte": datetime.strptime(start_date, "%Y-%m-%d"),
            "$lte": datetime.strptime(end_date, "%Y-%m-%d") + timedelta(days=1)
        }
    
    bills = list(db["bills"].find(query).sort("created_at", -1))
    
    # Calculate totals
    total_sales = sum(bill["total"] for bill in bills)
    total_bills = len(bills)
    
    # Payment method breakdown
    payment_methods = {}
    for bill in bills:
        method = bill["payment_method"]
        payment_methods[method] = payment_methods.get(method, 0) + bill["total"]
    
    return jsonify({
        "bills": bills,
        "summary": {
            "total_sales": total_sales,
            "total_bills": total_bills,
            "payment_methods": payment_methods
        }
    })

# ==================== SUPPLIER & PURCHASE MANAGEMENT ====================

@store_bp.post("/suppliers")
@role_required(["store", "admin"]) 
def add_supplier():
    data = request.get_json(force=True)
    required = ["name", "contact_person", "phone", "email"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400
    
    db = current_app.db
    supplier = {
        "name": data["name"],
        "contact_person": data["contact_person"],
        "phone": data["phone"],
        "email": data["email"],
        "address": data.get("address", ""),
        "gst_number": data.get("gst_number", ""),
        "rating": data.get("rating", 0),
        "on_time_delivery_rate": data.get("on_time_delivery_rate", 0),
        "quality_rating": data.get("quality_rating", 0),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = db["suppliers"].insert_one(supplier)
    return jsonify({"message": "Supplier added", "id": str(result.inserted_id)}), 201

@store_bp.get("/suppliers")
@role_required(["store", "admin"]) 
def list_suppliers():
    db = current_app.db
    suppliers = list(db["suppliers"].find({}).sort("name", 1))
    for supplier in suppliers:
        supplier["id"] = str(supplier.pop("_id"))
    return jsonify(suppliers)

@store_bp.post("/purchase-orders")
@role_required(["store", "admin"]) 
def create_purchase_order():
    data = request.get_json(force=True)
    required = ["supplier_id", "items"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400
    
    db = current_app.db
    
    # Calculate total
    total = 0.0
    for item in data["items"]:
        total += float(item.get("price", 0)) * int(item.get("quantity", 1))
    
    purchase_order = {
        "supplier_id": to_object_id(data["supplier_id"]),
        "items": data["items"],
        "total": round(total, 2),
        "status": "pending",
        "expected_delivery": data.get("expected_delivery"),
        "notes": data.get("notes", ""),
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    result = db["purchase_orders"].insert_one(purchase_order)
    return jsonify({
        "message": "Purchase order created",
        "id": str(result.inserted_id),
        "total": purchase_order["total"]
    }), 201

@store_bp.get("/purchase-orders")
@role_required(["store", "admin"]) 
def list_purchase_orders():
    db = current_app.db
    orders = list(db["purchase_orders"].find({}).sort("created_at", -1))
    for order in orders:
        order["id"] = str(order.pop("_id"))
        # Add supplier info
        supplier = db["suppliers"].find_one({"_id": order["supplier_id"]})
        order["supplier_name"] = supplier["name"] if supplier else "Unknown"
    return jsonify(orders)

# ==================== AI & ANALYTICS FEATURES ====================

@store_bp.get("/analytics/demand-prediction")
@role_required(["store", "admin"]) 
def get_demand_prediction():
    db = current_app.db
    
    # Get historical sales data
    sales_data = list(db["bills"].find({}).sort("created_at", -1).limit(100))
    
    # Simple demand prediction based on recent sales
    medicine_sales = {}
    for bill in sales_data:
        for item in bill["items"]:
            medicine_id = str(item["medicine_id"])
            if medicine_id not in medicine_sales:
                medicine_sales[medicine_id] = 0
            medicine_sales[medicine_id] += item["quantity"]
    
    # Get medicine details and predict demand
    predictions = []
    for medicine_id, total_sold in medicine_sales.items():
        medicine = db["medicines"].find_one({"_id": ObjectId(medicine_id)})
        if medicine:
            # Simple prediction: average daily sales * 30 days
            avg_daily_sales = total_sold / 30  # Assuming 30 days of data
            predicted_demand = avg_daily_sales * 30  # Next 30 days
            
            predictions.append({
                "medicine_id": medicine_id,
                "medicine_name": medicine["name"],
                "current_stock": medicine["quantity"],
                "predicted_demand": round(predicted_demand, 2),
                "stock_status": "Low" if medicine["quantity"] < predicted_demand else "Adequate"
            })
    
    return jsonify(predictions)

@store_bp.get("/analytics/expiry-alerts")
@role_required(["store", "admin"]) 
def get_expiry_alerts():
    db = current_app.db
    
    # Get medicines expiring in next 30 days
    thirty_days_from_now = (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d")
    expiring_medicines = list(db["medicines"].find({
        "expiry": {"$lte": thirty_days_from_now},
        "quantity": {"$gt": 0}
    }))
    
    alerts = []
    for medicine in expiring_medicines:
        days_to_expiry = (datetime.strptime(medicine["expiry"], "%Y-%m-%d") - datetime.utcnow()).days
        
        alerts.append({
            "medicine_id": str(medicine["_id"]),
            "medicine_name": medicine["name"],
            "batch_number": medicine["batch_number"],
            "quantity": medicine["quantity"],
            "expiry_date": medicine["expiry"],
            "days_to_expiry": days_to_expiry,
            "severity": "Critical" if days_to_expiry <= 7 else "Warning" if days_to_expiry <= 15 else "Info"
        })
    
    return jsonify(alerts)

@store_bp.get("/analytics/low-stock-alerts")
@role_required(["store", "admin"]) 
def get_low_stock_alerts():
    db = current_app.db
    
    # Get medicines with low stock
    low_stock_medicines = list(db["medicines"].find({
        "$expr": {"$lte": ["$quantity", "$min_stock_level"]}
    }))
    
    alerts = []
    for medicine in low_stock_medicines:
        alerts.append({
            "medicine_id": str(medicine["_id"]),
            "medicine_name": medicine["name"],
            "current_quantity": medicine["quantity"],
            "min_stock_level": medicine["min_stock_level"],
            "shortage": medicine["min_stock_level"] - medicine["quantity"],
            "severity": "Critical" if medicine["quantity"] == 0 else "Warning"
        })
    
    return jsonify(alerts)

# ==================== COMPLIANCE & SAFETY ====================

@store_bp.get("/compliance/controlled-substances")
@role_required(["store", "admin"]) 
def get_controlled_substances():
    db = current_app.db
    
    controlled_medicines = list(db["medicines"].find({
        "is_controlled": True
    }).sort("name", 1))
    
    for medicine in controlled_medicines:
        medicine["id"] = str(medicine.pop("_id"))
        
        # Get dispensing history
        dispensing_history = list(db["bills"].find({
            "items.medicine_id": medicine["id"]
        }).sort("created_at", -1).limit(10))
        
        medicine["recent_dispensing"] = len(dispensing_history)
    
    return jsonify(controlled_medicines)

@store_bp.get("/compliance/patient-dispensing-history")
@role_required(["store", "admin"]) 
def get_patient_dispensing_history():
    patient_id = request.args.get("patient_id")
    if not patient_id:
        return jsonify({"message": "Patient ID required"}), 400
    
    db = current_app.db
    
    # Get all bills for patient
    bills = list(db["bills"].find({
        "patient_id": to_object_id(patient_id)
    }).sort("created_at", -1))
    
    # Extract medicine dispensing history
    dispensing_history = []
    for bill in bills:
        for item in bill["items"]:
            medicine = db["medicines"].find_one({"_id": item["medicine_id"]})
            if medicine:
                dispensing_history.append({
                    "medicine_name": medicine["name"],
                    "quantity": item["quantity"],
                    "date": bill["created_at"],
                    "is_controlled": medicine.get("is_controlled", False),
                    "schedule_type": medicine.get("schedule_type", "")
                })
    
    return jsonify(dispensing_history)

# ==================== DIRECT SALES (NON-PRESCRIPTION) ====================

@store_bp.post("/direct-sales")
@role_required(["store", "admin"]) 
def create_direct_sale():
    data = request.get_json(force=True)
    required = ["customer_id", "items", "payment_method"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing required fields"}), 400

    db = current_app.db
    
    # Validate customer exists
    customer = db["patients"].find_one({"_id": to_object_id(data["customer_id"])})
    if not customer:
        return jsonify({"message": "Customer not found"}), 404
    
    # Calculate total and validate stock
    total = 0.0
    sale_items = []
    
    for item in data["items"]:
        medicine = db["medicines"].find_one({"_id": to_object_id(item["medicine_id"])})
        if not medicine:
            return jsonify({"message": f"Medicine {item['medicine_id']} not found"}), 400
        
        if medicine["quantity"] < item["quantity"]:
            return jsonify({"message": f"Insufficient stock for {medicine['name']}"}), 400
        
        item_total = medicine["price"] * item["quantity"]
        total += item_total
        
        sale_items.append({
            "medicine_id": to_object_id(item["medicine_id"]),
            "name": medicine["name"],
            "price": medicine["price"],
            "quantity": item["quantity"],
            "total": item_total
        })
    
    # Update stock quantities
    for item in sale_items:
        db["medicines"].update_one(
            {"_id": item["medicine_id"]},
            {"$inc": {"quantity": -item["quantity"]}}
        )
        
        # Record stock movement
        stock_movement = {
            "medicine_id": item["medicine_id"],
            "quantity_change": -item["quantity"],
            "reason": "Direct Sale",
            "customer_id": to_object_id(data["customer_id"]),
            "timestamp": datetime.utcnow(),
            "user_id": request.user_id
        }
        db["stock_movements"].insert_one(stock_movement)
    
    # Create bill
    bill = {
        "customer_id": to_object_id(data["customer_id"]),
        "items": sale_items,
        "subtotal": total,
        "tax": round(total * 0.05, 2),  # 5% tax
        "total": round(total * 1.05, 2),
        "payment_method": data["payment_method"],
        "payment_status": "completed",
        "sale_type": "direct",  # Distinguish from prescription-based sales
        "created_at": datetime.utcnow()
    }
    
    bill_result = db["bills"].insert_one(bill)
    
    return jsonify({
        "message": "Direct sale completed",
        "bill_id": str(bill_result.inserted_id),
        "total": bill["total"],
        "customer_name": customer.get("name", "Unknown")
    }), 201

# ==================== BARCODE/QR CODE SCANNING ====================

@store_bp.get("/medicines/barcode/<barcode>")
@role_required(["store", "admin"]) 
def get_medicine_by_barcode(barcode: str):
    db = current_app.db
    
    medicine = db["medicines"].find_one({"barcode": barcode})
    if not medicine:
        return jsonify({"message": "Medicine not found"}), 404
    
    medicine["id"] = str(medicine.pop("_id"))
    return jsonify(medicine)

@store_bp.get("/medicines/qr/<qr_code>")
@role_required(["store", "admin"]) 
def get_medicine_by_qr(qr_code: str):
    db = current_app.db
    
    medicine = db["medicines"].find_one({"qr_code": qr_code})
    if not medicine:
        return jsonify({"message": "Medicine not found"}), 404
    
    medicine["id"] = str(medicine.pop("_id"))
    return jsonify(medicine)

# ==================== DASHBOARD STATISTICS ====================

@store_bp.get("/dashboard/stats")
@role_required(["store", "admin"]) 
def get_dashboard_stats():
    db = current_app.db
    
    # Total medicines
    total_medicines = db["medicines"].count_documents({})
    
    # Low stock medicines
    low_stock_count = db["medicines"].count_documents({
        "$expr": {"$lte": ["$quantity", "$min_stock_level"]}
    })
    
    # Expiring medicines (next 30 days)
    thirty_days_from_now = (datetime.utcnow() + timedelta(days=30)).strftime("%Y-%m-%d")
    expiring_count = db["medicines"].count_documents({
        "expiry": {"$lte": thirty_days_from_now},
        "quantity": {"$gt": 0}
    })
    
    # Today's sales
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    today_sales = list(db["bills"].find({
        "created_at": {"$gte": today_start}
    }))
    today_total = sum(bill["total"] for bill in today_sales)
    
    # Pending orders
    pending_orders = db["medicine_orders"].count_documents({"status": "pending"})
    
    # Total suppliers
    total_suppliers = db["suppliers"].count_documents({})
    
    return jsonify({
        "total_medicines": total_medicines,
        "low_stock_count": low_stock_count,
        "expiring_count": expiring_count,
        "today_sales": today_total,
        "today_bills": len(today_sales),
        "pending_orders": pending_orders,
        "total_suppliers": total_suppliers
    })
