from flask import Blueprint, request, jsonify, current_app
from utils import role_required, to_object_id
from datetime import datetime

store_bp = Blueprint("store", __name__)


@store_bp.post("/medicines")
@role_required(["store", "admin"]) 
def add_medicine():
    data = request.get_json(force=True)
    required = ["name", "sku", "price", "quantity", "expiry"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400

    db = current_app.db
    med = {
        "name": data["name"],
        "sku": data["sku"],
        "price": float(data["price"]),
        "quantity": int(data["quantity"]),
        "expiry": data["expiry"],
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow(),
    }
    db["medicines"].insert_one(med)
    return jsonify({"message": "Medicine added"}), 201


@store_bp.get("/medicines")
@role_required(["store", "admin", "doctor"]) 
def list_medicines():
    db = current_app.db
    items = list(db["medicines"].find({}).sort("name", 1))
    for it in items:
        it["id"] = str(it.pop("_id"))
    return jsonify(items)


@store_bp.put("/medicines/<medicine_id>")
@role_required(["store", "admin"]) 
def update_medicine(medicine_id: str):
    db = current_app.db
    payload = request.get_json(force=True)
    payload["updatedAt"] = datetime.utcnow()
    db["medicines"].update_one({"_id": to_object_id(medicine_id)}, {"$set": payload})
    return jsonify({"message": "Updated"})


@store_bp.post("/billing")
@role_required(["store"]) 
def create_bill():
    data = request.get_json(force=True)
    required = ["patientId", "items"]
    if not all(k in data for k in required):
        return jsonify({"message": "Missing fields"}), 400

    total = 0.0
    for item in data["items"]:
        total += float(item.get("price", 0)) * int(item.get("quantity", 1))

    db = current_app.db
    bill = {
        "patientId": to_object_id(data["patientId"]),
        "items": data["items"],
        "total": round(total, 2),
        "createdAt": datetime.utcnow(),
    }
    db["billing"].insert_one(bill)
    return jsonify({"message": "Bill generated", "total": bill["total"]}), 201 