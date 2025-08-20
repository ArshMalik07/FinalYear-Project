import React, { useState } from "react";
import { api } from "@/api/client";
import { useNavigate, Link } from "react-router-dom";

const roles = ["admin", "doctor", "patient", "store", "diagnostic"] as const;

type Role = (typeof roles)[number];

const RegisterPage: React.FC = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("patient");
  const [age, setAge] = useState<string>("");
  const [gender, setGender] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const profile: Record<string, unknown> = {};
      if (age) profile.age = Number(age);
      if (gender) profile.gender = gender;
      await api.post("/auth/register", {
        fullName,
        email,
        password,
        role,
        profile,
      });
      navigate("/login");
    } catch (err: any) {
      setError(err?.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-100 via-purple-50 to-white px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        {/* Branding */}
        <div className="text-center mb-6">
          <div className="text-indigo-700 text-3xl font-bold">
            🏥 Accha Hospital
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Join our trusted healthcare community
          </p>
        </div>

        {/* Title */}
        <h1 className="text-xl font-semibold text-gray-800 mb-4 text-center">
          Create Your Account
        </h1>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <input
            className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <input
            className="w-full border rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {/* Role Dropdown */}
          <select
            className="w-full border rounded-lg p-3 text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            {roles.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0).toUpperCase() + r.slice(1)}
              </option>
            ))}
          </select>

          {/* Age & Gender */}
          <div className="grid grid-cols-2 gap-3">
            <input
              className="border rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="Age (optional)"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
            <input
              className="border rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="Gender (optional)"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
            />
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm p-2 rounded">
              {error}
            </div>
          )}

          <button
            disabled={loading}
            className="w-full bg-indigo-600 text-white rounded-lg p-3 text-sm font-medium hover:bg-indigo-700 transition disabled:opacity-70"
          >
            {loading ? "Creating Account..." : "Register"}
          </button>
        </form>

        {/* Extra Links */}
        <div className="text-sm text-gray-600 mt-4 text-center">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 hover:underline">
            Login
          </Link>
        </div>

        {/* Health Conscious Note */}
        <div className="mt-6 text-xs text-gray-500 text-center border-t pt-4">
          💡 <span className="font-medium">Health Tip:</span> Regular health
          check-ups help detect problems early. Book your first appointment
          after registering!
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
