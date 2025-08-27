import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";

const Card: React.FC<{ title: string; desc: string; to: string }> = ({
  title,
  desc,
  to,
}) => (
  <Link to={to} className="block card card-hover border">
    <div className="text-lg font-semibold mb-2 text-indigo-700">{title}</div>
    <div className="text-sm text-gray-600 leading-relaxed">{desc}</div>
  </Link>
);

const ApplicationDashboard: React.FC = () => {
  const { user } = useSelector((s: RootState) => s.auth);
  const navigate = useNavigate();

  const goToPortal = () => {
    if (!user) return navigate("/login");
    const redirect: Record<string, string> = {
      patient: "/patient",
      doctor: "/doctor",
      store: "/store",
      diagnostic: "/diagnostic",
      admin: "/admin",
    };
    navigate(redirect[user.role] || "/");
  };

  return (
    <div className="min-h-[80vh] bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Hero Section */}
        <div className="rounded-2xl brand-gradient p-10 text-white shadow-lg">
          <h1 className="text-3xl md:text-4xl font-bold">
            Welcome to Accha Hospital
          </h1>
          <p className="text-white/90 mt-3 text-lg max-w-3xl">
            Trusted healthcare platform bringing together{" "}
            <span className="font-semibold">
              patients, doctors, diagnostics,
            </span>{" "}
            and <span className="font-semibold">pharmacy</span> under one roof.
            Powered by AI for smarter health decisions.
          </p>
          <div className="mt-6 flex gap-3 flex-wrap">
            <button
              onClick={goToPortal}
              className="btn-primary !bg-white !text-indigo-700 hover:!bg-white"
            >
              {user ? "Go to My Portal" : "Get Started"}
            </button>
            {!user && (
              <Link
                to="/register"
                className="btn-secondary !bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
              >
                Register Now
              </Link>
            )}
          </div>
        </div>

        {/* Why Choose Section */}
        <div className="mt-14">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">
            Why Choose Accha Hospital?
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="card text-center">
              <h3 className="font-semibold text-indigo-700 mb-2">24/7 Care</h3>
              <p className="text-sm text-gray-600">
                Emergency and routine care available anytime with our dedicated
                team.
              </p>
            </div>
            <div className="card text-center">
              <h3 className="font-semibold text-indigo-700 mb-2">
                Trusted Doctors
              </h3>
              <p className="text-sm text-gray-600">
                Experienced specialists providing world-class treatment with
                compassion.
              </p>
            </div>
            <div className="card text-center">
              <h3 className="font-semibold text-indigo-700 mb-2">
                Advanced Technology
              </h3>
              <p className="text-sm text-gray-600">
                AI-powered diagnosis and modern equipment for accurate
                healthcare.
              </p>
            </div>
          </div>
        </div>

        {/* Modules */}
        <div className="grid md:grid-cols-3 gap-6 mt-14">
          <Card
            title="Patient"
            desc="Book appointments, access prescriptions, use our AI symptom checker, and track health records."
            to="/login"
          />
          <Card
            title="Doctor"
            desc="Manage schedules, create digital prescriptions, monitor patients, and leverage AI assistant."
            to="/login"
          />
          <Card
            title="Diagnostics"
            desc="Upload lab reports, AI-powered analysis, and direct integration with patient profiles."
            to="/login"
          />
          <Card
            title="Medical Store"
            desc="Seamlessly manage medicine inventory, billing, and stock updates in real time."
            to="/login"
          />
          <Card
            title="Admin"
            desc="Complete control over users, analytics, hospital workflow, and system settings."
            to="/login"
          />
          <div className="card">
            <div className="text-lg font-semibold mb-2 text-indigo-700">
              AI Features
            </div>
            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
              <li>Smart symptom-based disease prediction</li>
              <li>Medical report summarization with insights</li>
              <li>Health trends & personalized recommendations</li>
            </ul>
          </div>
        </div>

        {/* Health & Wellness Section */}
        <div className="mt-14 card">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 text-center">
            Health & Wellness Tips
          </h2>
          <ul className="grid md:grid-cols-2 gap-4 text-sm text-gray-700 list-disc pl-5">
            <li>
              Maintain a balanced diet rich in fruits, vegetables, and whole
              grains.
            </li>
            <li>Stay hydrated — drink at least 8 glasses of water daily.</li>
            <li>Exercise for at least 30 minutes, 5 days a week.</li>
            <li>Get regular health check-ups and screenings.</li>
            <li>Practice mindfulness & stress management techniques.</li>
            <li>Avoid smoking and limit alcohol consumption.</li>
            <li>Ensure 7–8 hours of quality sleep every night.</li>
            <li>Wash hands regularly to prevent infections.</li>
          </ul>
        </div>

        {/* Emergency Contact Section */}
        <div className="mt-14 text-center">
          <h2 className="text-xl font-bold text-gray-800">
            Emergency Helpline
          </h2>
          <p className="mt-2 text-gray-600">
            Call our 24/7 emergency number:{" "}
            <span className="font-semibold text-indigo-700">
              +91 98765 43210
            </span>
          </p>
          <p className="text-gray-600">
            For ambulance service, dial:{" "}
            <span className="font-semibold text-red-600">102</span>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ApplicationDashboard;
