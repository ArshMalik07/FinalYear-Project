import React, { useEffect, useMemo, useState, Fragment } from "react";
// Heroicons - you already have these!
import {
  UserCircleIcon,
  CalendarDaysIcon,
  UsersIcon,
  ClipboardDocumentListIcon,
  SparklesIcon,
  PlusIcon,
  BellAlertIcon,
  ArrowRightIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
  MagnifyingGlassIcon,
  PaperAirplaneIcon,
  Cog6ToothIcon,
} from "@heroicons/react/24/outline";
import { api } from "@/api/client";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { motion, AnimatePresence } from "framer-motion";

// --- Type Definitions (from original component) ---
type Appointment = {
  id: string;
  patientId: string;
  scheduleAt: string;
  status: string;
  patient?: { fullName: string };
};
type Availability = { id: string; date: string; slots: string[] };
type Patient = { id: string; fullName: string; email: string; profile?: any };

// --- Self-Contained, Reusable UI Components for the New Design ---

const NavItem: React.FC<{
  title: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}> = ({ title, icon, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center w-full gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-indigo-600 text-white shadow-md"
        : "text-gray-600 hover:bg-gray-200 hover:text-gray-900"
    }`}
  >
    {icon}
    <span>{title}</span>
  </button>
);

const PatientModal: React.FC<{ patientId: string; onClose: () => void }> = ({
  patientId,
  onClose,
}) => {
  // Moved modal-specific logic inside for better encapsulation
  const [patientData, setPatientData] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatient = async () => {
      setLoading(true);
      try {
        const r = await api.get(`/doctor/patient/${patientId}`);
        setPatientData(r.data);
      } catch (err) {
        console.error("Failed to fetch patient", err);
        onClose(); // Close if fetch fails
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [patientId, onClose]);

  return (
    <div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-gray-200"
        onClick={(e) => e.stopPropagation()} // Prevent closing on inner click
      >
        <div className="p-6 border-b border-gray-100 flex items-center gap-4">
          <UserCircleIcon className="w-12 h-12 text-indigo-500" />
          <div>
            <h3 className="font-bold text-lg text-gray-900">
              {patientData?.fullName || "Loading..."}
            </h3>
            <p className="text-sm text-gray-500">
              {patientData?.email || "..."}
            </p>
          </div>
        </div>
        <div className="p-6">
          {loading && (
            <p className="text-gray-500 text-center">
              Loading patient details...
            </p>
          )}
          {!loading && patientData && (
            <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div className="font-semibold text-gray-500">Age:</div>{" "}
              <div>{patientData.profile?.age ?? "N/A"}</div>
              <div className="font-semibold text-gray-500">Gender:</div>{" "}
              <div>{patientData.profile?.gender ?? "N/A"}</div>
              <div className="font-semibold text-gray-500">Contact:</div>{" "}
              <div>{patientData.profile?.contact ?? "N/A"}</div>
              <div className="font-semibold text-gray-500 col-span-2 mt-2">
                Address:
              </div>
              <div className="col-span-2 text-gray-800">
                {patientData.profile?.address ?? "No address on file."}
              </div>
            </div>
          )}
        </div>
        <div className="p-4 bg-gray-50/70 text-right rounded-b-2xl">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold text-gray-700 bg-white border rounded-lg shadow-sm hover:bg-gray-100 transition"
          >
            Close
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// --- Main Doctor Dashboard Component ---
const DoctorDashboard: React.FC = () => {
  // --- State and Logic (UNCHANGED) ---
  const { user } = useSelector((s: RootState) => s.auth);
  const [activeTab, setActiveTab] = useState<
    "schedule" | "availability" | "prescriptions" | "ai" | "patients"
  >("schedule");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<string>("");
  const [diagnosis, setDiagnosis] = useState("");
  const [medicines, setMedicines] = useState<
    Array<{ name: string; dose?: string; frequency?: string; days?: number }>
  >([{ name: "" }]);
  const [availDate, setAvailDate] = useState("");
  const [availSlots, setAvailSlots] = useState<string>("");
  const [myAvailability, setMyAvailability] = useState<Availability[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [savingAvailability, setSavingAvailability] = useState(false);
  const [savingPrescription, setSavingPrescription] = useState(false);
  const [updatingApptId, setUpdatingApptId] = useState<string | null>(null);
  const [aiSymptoms, setAiSymptoms] = useState("fever, cough");
  const [aiPredictions, setAiPredictions] = useState<
    Array<{ disease: string; probability: number }>
  >([]);
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<
    Array<{ id: string; fullName?: string; email?: string }>
  >([]);
  const [patientModalId, setPatientModalId] = useState<string | null>(null);

  // Using a notice state instead of alert() for a better UX
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notice]);

  const loadAppointments = async () => {
    setAppointmentsLoading(true);
    try {
      const r = await api.get("/doctor/appointments");
      setAppointments(r.data);
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to load appointments",
      });
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  };
  const loadPatients = async () => {
    setPatientsLoading(true);
    try {
      const r = await api.get("/doctor/patients");
      setPatients(r.data);
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to load patients",
      });
      setPatients([]);
    } finally {
      setPatientsLoading(false);
    }
  };
  const loadAvailability = async () => {
    setAvailabilityLoading(true);
    try {
      const r = await api.get("/doctor/availability");
      setMyAvailability(r.data);
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to load availability",
      });
      setMyAvailability([]);
    } finally {
      setAvailabilityLoading(false);
    }
  };
  useEffect(() => {
    loadAppointments();
    loadPatients();
    loadAvailability();
  }, []);
  const searchPatients = async (q: string) => {
    setPatientQuery(q);
    if (!q || q.length < 2) {
      setPatientResults([]);
      return;
    }
    try {
      const res = await api.get("/diagnostic/patients/search", {
        params: { q },
      });
      setPatientResults(res.data);
    } catch (err: any) {
      console.error("Patient search failed", err);
      setPatientResults([]);
    }
  };
  const choosePatient = (id: string, name: string) => {
    setSelectedPatient(id);
    setPatientQuery(name);
    setPatientResults([]);
  };
  const savePrescription = async () => {
    if (!selectedPatient || !diagnosis) {
      setNotice({
        type: "error",
        text: "Select a patient and enter diagnosis",
      });
      return;
    }
    setSavingPrescription(true);
    try {
      await api.post("/doctor/prescriptions", {
        patientId: selectedPatient,
        diagnosis,
        medicines,
      });
      setDiagnosis("");
      setMedicines([{ name: "" }]);
      setSelectedPatient("");
      setPatientQuery("");
      setNotice({ type: "success", text: "Prescription saved!" });
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to save prescription",
      });
    } finally {
      setSavingPrescription(false);
    }
  };
  const addMedicineRow = () => setMedicines((prev) => [...prev, { name: "" }]);
  const updateMedicine = (idx: number, key: string, value: any) =>
    setMedicines((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [key]: value } : m))
    );
  const saveAvailability = async () => {
    if (!availDate) {
      setNotice({ type: "error", text: "Please choose a date" });
      return;
    }
    const slots = availSlots
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (slots.length === 0) {
      setNotice({
        type: "error",
        text: "Please enter at least one slot (e.g., 09:00, 09:30)",
      });
      return;
    }
    setSavingAvailability(true);
    try {
      await api.post("/doctor/availability", { date: availDate, slots });
      setAvailSlots("");
      await loadAvailability();
      setNotice({ type: "success", text: "Availability saved" });
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to save availability",
      });
    } finally {
      setSavingAvailability(false);
    }
  };
  const updateAppointmentStatus = async (
    id: string,
    status: "scheduled" | "completed" | "cancelled"
  ) => {
    setUpdatingApptId(id);
    try {
      await api.put(`/doctor/appointments/${id}/status`, { status });
      await loadAppointments();
      setNotice({ type: "success", text: `Appointment ${status}` });
    } catch (err: any) {
      setNotice({
        type: "error",
        text: err?.response?.data?.message || "Failed to update appointment",
      });
    } finally {
      setUpdatingApptId(null);
    }
  };
  const runAi = async () => {
    const r = await api.post("/ai/symptom-check", {
      symptoms: aiSymptoms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setAiPredictions(r.data.predictions);
  };
  const apptCounts = useMemo(
    () => ({
      total: appointments.length,
      today: appointments.filter(
        (a) =>
          new Date(a.scheduleAt).toDateString() === new Date().toDateString()
      ).length,
    }),
    [appointments]
  );

  // --- JSX (THE MAGIC) ---
  return (
    <>
      {/* Animated Notice/Toast Component */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 20, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`fixed top-0 right-1/2 translate-x-1/2 z-50 flex items-center gap-3 rounded-lg p-3 shadow-2xl text-sm font-semibold text-white ${
              notice.type === "success" ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircleIcon className="h-5 w-5" />
            ) : (
              <XCircleIcon className="h-5 w-5" />
            )}
            {notice.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* The new two-column layout */}
      <div className="flex h-screen bg-gray-100 font-sans">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white/95 backdrop-blur-sm border-r border-gray-200 p-4 flex flex-col">
          <div className="flex items-center gap-2 mb-8">
            <SparklesIcon className="h-8 w-8 text-indigo-600" />
            <h1 className="text-xl font-bold text-gray-800">Doctor OS</h1>
          </div>
          <nav className="space-y-2">
            <NavItem
              title="My Schedule"
              icon={<CalendarDaysIcon className="w-6 h-6" />}
              isActive={activeTab === "schedule"}
              onClick={() => setActiveTab("schedule")}
            />
            <NavItem
              title="Set Availability"
              icon={<ClockIcon className="w-6 h-6" />}
              isActive={activeTab === "availability"}
              onClick={() => setActiveTab("availability")}
            />
            <NavItem
              title="Prescriptions"
              icon={<ClipboardDocumentListIcon className="w-6 h-6" />}
              isActive={activeTab === "prescriptions"}
              onClick={() => setActiveTab("prescriptions")}
            />
            <NavItem
              title="My Patients"
              icon={<UsersIcon className="w-6 h-6" />}
              isActive={activeTab === "patients"}
              onClick={() => setActiveTab("patients")}
            />
            <NavItem
              title="AI Assistant"
              icon={<SparklesIcon className="w-6 h-6" />}
              isActive={activeTab === "ai"}
              onClick={() => setActiveTab("ai")}
            />
          </nav>
          <div className="mt-auto">
            <div className="border-t border-gray-200 pt-4 flex items-center gap-3">
              <UserCircleIcon className="w-10 h-10 text-gray-500" />
              <div>
                <p className="font-semibold text-sm text-gray-800">
                  {user?.fullName || "Doctor"}
                </p>
                <p className="text-xs text-gray-500">
                  {user?.email || "doctor@email.com"}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-6 lg:p-8 overflow-y-auto">
          <header className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-gray-900">
                Welcome back, Dr. {user?.fullName?.split(" ").pop()}!
              </h2>
              <p className="text-gray-600 mt-1">
                Here's what your day looks like.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <button className="relative text-gray-500 hover:text-gray-800 transition">
                <BellAlertIcon className="w-6 h-6" />
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-red-500 border-2 border-white justify-center items-center text-xs text-white">
                    1
                  </span>
                </span>
              </button>
              <button
                onClick={() => setActiveTab("prescriptions")}
                className="flex items-center gap-2 bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-indigo-700 transition"
              >
                <PlusIcon className="w-5 h-5" /> New Prescription
              </button>
            </div>
          </header>

          {/* Tab Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              {/* SCHEDULE TAB */}
              {activeTab === "schedule" && (
                <div className="space-y-4">
                  <h3 className="font-bold text-xl text-gray-800">
                    Today's Appointments ({apptCounts.today})
                  </h3>
                  {appointments
                    .filter(
                      (a) =>
                        new Date(a.scheduleAt).toDateString() ===
                        new Date().toDateString()
                    )
                    .map((a) => (
                      <div
                        key={a.id}
                        className="bg-white rounded-lg shadow-sm p-4 flex items-center justify-between transition hover:shadow-lg hover:border-indigo-500 border border-transparent"
                      >
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-2 h-16 rounded-full ${
                              a.status === "completed"
                                ? "bg-green-400"
                                : a.status === "cancelled"
                                ? "bg-red-400"
                                : "bg-blue-400"
                            }`}
                          ></div>
                          <div>
                            <p className="font-bold text-gray-800">
                              {a.patient?.fullName || a.patientId.slice(0, 8)}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(a.scheduleAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setPatientModalId(a.patientId)}
                            className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-white border rounded-md shadow-sm hover:bg-gray-100"
                          >
                            View Patient
                          </button>
                          <button
                            disabled={
                              updatingApptId === a.id ||
                              a.status === "completed"
                            }
                            onClick={() =>
                              updateAppointmentStatus(a.id, "completed")
                            }
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-green-500 rounded-md shadow-sm hover:bg-green-600 disabled:bg-gray-300"
                          >
                            Complete
                          </button>
                          <button
                            disabled={
                              updatingApptId === a.id ||
                              a.status === "cancelled"
                            }
                            onClick={() =>
                              updateAppointmentStatus(a.id, "cancelled")
                            }
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-red-500 rounded-md shadow-sm hover:bg-red-600 disabled:bg-gray-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
              {/* PRESCRIPTIONS TAB */}
              {activeTab === "prescriptions" && (
                <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
                  <h3 className="font-bold text-xl text-gray-800 mb-4 border-b pb-3">
                    Create New Prescription
                  </h3>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2">
                      <label className="text-sm font-semibold text-gray-700 block mb-1">
                        Patient
                      </label>
                      <div className="relative">
                        <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                        <input
                          value={patientQuery}
                          onChange={(e) => searchPatients(e.target.value)}
                          placeholder="Search and select a patient..."
                          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
                        />
                        {patientResults.length > 0 && (
                          <div className="absolute z-10 bg-white border rounded w-full max-h-40 overflow-auto shadow-xl mt-1">
                            {patientResults.map((p) => (
                              <button
                                type="button"
                                key={p.id}
                                onClick={() =>
                                  choosePatient(p.id, p.fullName || "")
                                }
                                className="w-full text-left px-3 py-2 hover:bg-indigo-50 text-sm"
                              >
                                {p.fullName || "Unnamed"} —{" "}
                                {p.email || "no email"}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <label className="text-sm font-semibold text-gray-700 block mb-1">
                        Diagnosis
                      </label>
                      <textarea
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="Enter patient's diagnosis"
                        rows={3}
                        className="w-full p-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="mt-6">
                    <h4 className="text-md font-bold text-gray-800 mb-2">
                      Medicines
                    </h4>
                    <div className="space-y-3">
                      {medicines.map((m, i) => (
                        <div key={i} className="grid grid-cols-10 gap-3">
                          <input
                            className="border rounded-lg p-2 col-span-3"
                            placeholder="Name (e.g., Paracetamol)"
                            value={m.name}
                            onChange={(e) =>
                              updateMedicine(i, "name", e.target.value)
                            }
                          />
                          <input
                            className="border rounded-lg p-2 col-span-2"
                            placeholder="Dose (e.g., 500mg)"
                            value={m.dose || ""}
                            onChange={(e) =>
                              updateMedicine(i, "dose", e.target.value)
                            }
                          />
                          <input
                            className="border rounded-lg p-2 col-span-3"
                            placeholder="Frequency (e.g., 1-1-1)"
                            value={m.frequency || ""}
                            onChange={(e) =>
                              updateMedicine(i, "frequency", e.target.value)
                            }
                          />
                          <input
                            className="border rounded-lg p-2 col-span-2"
                            placeholder="Days (e.g., 5)"
                            value={m.days || ""}
                            onChange={(e) =>
                              updateMedicine(
                                i,
                                "days",
                                Number(e.target.value || 0)
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={addMedicineRow}
                      className="mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                    >
                      + Add Another Medicine
                    </button>
                  </div>
                  <div className="border-t mt-6 pt-4 text-right">
                    <button
                      onClick={savePrescription}
                      disabled={savingPrescription}
                      className="inline-flex items-center gap-2 bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg shadow-md hover:bg-indigo-700 transition disabled:bg-gray-400"
                    >
                      <PaperAirplaneIcon className="w-5 h-5" />{" "}
                      {savingPrescription
                        ? "Saving..."
                        : "Save and Send Prescription"}
                    </button>
                  </div>
                </div>
              )}
              {/* Other tabs content would go here in a similar fashion */}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {patientModalId && (
          <PatientModal
            patientId={patientModalId}
            onClose={() => setPatientModalId(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default DoctorDashboard;
