from flask import Flask, jsonify
from config import Config
from extensions import jwt, Mongo, cors
from routes.auth_routes import auth_bp
from routes.patient_routes import patient_bp
from routes.doctor_routes import doctor_bp
from routes.store_routes import store_bp
from routes.diagnostic_routes import diagnostic_bp
from routes.admin_routes import admin_bp
from routes.ai_routes import ai_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    # Extensions
    jwt.init_app(app)
    Mongo.init_app(app)
    cors(app, resources={r"/*": {"origins": Config.cors_origins_list()}}, supports_credentials=True)

    # Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(patient_bp, url_prefix="/api/patient")
    app.register_blueprint(doctor_bp, url_prefix="/api/doctor")
    app.register_blueprint(store_bp, url_prefix="/api/store")
    app.register_blueprint(diagnostic_bp, url_prefix="/api/diagnostic")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(ai_bp, url_prefix="/api/ai")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=8000, debug=Config.ENVIRONMENT == "development") 