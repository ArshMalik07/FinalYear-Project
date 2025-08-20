from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token
from datetime import datetime
from utils import hash_password, verify_password

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/register")
def register():
    data = request.get_json(force=True)
    required = ["fullName", "email", "password", "role"]
    if not all(key in data for key in required):
        return jsonify({"message": "Missing required fields"}), 400

    role = data.get("role")
    if role not in ["admin", "doctor", "patient", "store", "diagnostic"]:
        return jsonify({"message": "Invalid role"}), 400

    db = current_app.db
    users = db["users"]

    existing = users.find_one({"email": data["email"].lower()})
    if existing:
        return jsonify({"message": "Email already registered"}), 409

    user_doc = {
        "fullName": data["fullName"],
        "email": data["email"].lower(),
        "passwordHash": hash_password(data["password"]),
        "role": role,
        "createdAt": datetime.utcnow(),
        "profile": data.get("profile", {}),
        "isActive": True,
    }
    users.insert_one(user_doc)

    return jsonify({"message": "Registered successfully"}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(force=True)
    email = data.get("email", "").lower()
    password = data.get("password")
    if not email or not password:
        return jsonify({"message": "Email and password required"}), 400

    db = current_app.db
    users = db["users"]
    user = users.find_one({"email": email, "isActive": True})
    if not user or not verify_password(password, user.get("passwordHash", "")):
        return jsonify({"message": "Invalid credentials"}), 401

    claims = {"role": user["role"], "email": user["email"], "uid": str(user["_id"]) }
    access_token = create_access_token(identity=str(user["_id"]), additional_claims=claims)

    return jsonify({
        "accessToken": access_token,
        "user": {
            "id": str(user["_id"]),
            "fullName": user.get("fullName"),
            "email": user.get("email"),
            "role": user.get("role"),
            "profile": user.get("profile", {}),
        }
    }) 