from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import create_access_token
from datetime import datetime
from bson import ObjectId
from utils import (
    hash_password,
    verify_password,
    generate_reset_token,
    send_email,
    create_password_reset_record,
    validate_and_consume_reset_token,
)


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


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(force=True)
    email = (data.get("email") or "").lower().strip()
    if not email:
        return jsonify({"message": "Email is required"}), 400

    db = current_app.db
    users = db["users"]
    user = users.find_one({"email": email, "isActive": True})

    # Always return a generic message to avoid user enumeration
    if not user:
        return jsonify({"message": "If an account exists, a reset link has been sent"})

    token = generate_reset_token()
    create_password_reset_record(str(user["_id"]), token)

    app_base = current_app.config.get("APP_BASE_URL", "http://localhost:5173")
    reset_link = f"{app_base}/reset-password?token={token}"
    subject = "Reset your password"
    html = f"""
        <p>Hello {user.get('fullName','') or 'User'},</p>
        <p>We received a request to reset your password. Click the link below to set a new password:</p>
        <p><a href='{reset_link}'>Reset Password</a></p>
        <p>This link will expire in 30 minutes. If you didn't request this, you can ignore this email.</p>
    """
    send_email(user.get("email"), subject, html, text_body=f"Reset your password: {reset_link}")

    # In development, also log the reset link for convenience
    try:
        if current_app.config.get("ENVIRONMENT") == "development":
            current_app.logger.info("Password reset link for %s: %s", email, reset_link)
    except Exception:
        pass

    return jsonify({"message": "If an account exists, a reset link has been sent"})


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(force=True)
    token = (data.get("token") or "").strip()
    new_password = data.get("password")
    if not token or not new_password or len(new_password) < 6:
        return jsonify({"message": "Invalid token or password too short"}), 400

    user_id = validate_and_consume_reset_token(token)
    if not user_id:
        return jsonify({"message": "Invalid or expired token"}), 400

    db = current_app.db
    users = db["users"]
    try:
        users.update_one({"_id": ObjectId(user_id)}, {"$set": {"passwordHash": hash_password(new_password)}})
    except Exception:
        return jsonify({"message": "Server error updating password"}), 500

    return jsonify({"message": "Password has been reset successfully"})