import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { setCredentials } from "@/features/auth/authSlice";
import { api } from "@/api/client";
import { useNavigate, Link } from "react-router-dom";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { email, password });
      dispatch(setCredentials(res.data));
      navigate("/");
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-50 to-white px-4">
      <div className="w-full max-w-md card card-hover">
        {/* Hospital Branding */}
        <div className="text-center mb-6">
          <div className="text-indigo-700 text-3xl font-bold">
            🏥 Accha Hospital
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Your trusted healthcare partner
          </p>
        </div>

        {/* Login Title */}
        <h1 className="text-xl font-semibold text-gray-800 mb-4 text-center">
          Sign in to your account
        </h1>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <input
            className="input"
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            className="input"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-2 rounded">
              {error}
            </div>
          )}

          <button disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        {/* Extra Links */}
        <div className="flex justify-between items-center mt-4 text-sm">
          <Link
            to="/forgot-password"
            className="text-indigo-600 hover:underline"
          >
            Forgot Password?
          </Link>
          <Link to="/register" className="text-indigo-600 hover:underline">
            Register
          </Link>
        </div>

        {/* Health Conscious Note */}
        <div className="mt-6 text-xs text-gray-500 text-center border-t pt-4">
          💡 <span className="font-medium">Health Tip:</span> A strong password
          keeps your account and medical records safe. Use at least 8 characters
          with numbers & symbols.
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
