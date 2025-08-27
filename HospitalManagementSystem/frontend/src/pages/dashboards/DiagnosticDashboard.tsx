import React, { useEffect, useState, useMemo } from "react";
import { api } from "@/api/client";
import { useSelector } from "react-redux";
import type { RootState } from "@/store";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  FlaskConical,
  CalendarClock,
  ShoppingCart,
  CreditCard,
  User,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Sparkles,
  ChevronRight,
  AlertTriangle,
  FileCheck,
} from "lucide-react";

// --- Type Definitions (from original component) ---
type Report = {
  id: string;
  title: string;
  createdAt?: string;
  finalized?: boolean;
};
type Order = {
  id: string;
  status: string;
  priority: string;
  tests: Array<any>;
  createdAt?: string;
};
type Slot = {
  id: string;
  machineId: string;
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  bookedCount: number;
};

// --- Self-Contained, Reusable UI Components ---
const TabButton: React.FC<{
  title: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}> = ({ title, icon, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`relative flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors duration-200 rounded-md ${
      isActive ? "text-indigo-600" : "text-gray-600 hover:bg-gray-200"
    }`}
  >
    {icon}
    <span>{title}</span>
    {isActive && (
      <motion.div
        layoutId="activeTabIndicator"
        className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 rounded-full"
      />
    )}
  </button>
);

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <div
    className={`bg-white rounded-xl shadow-sm border border-gray-100 p-6 ${className}`}
  >
    {children}
  </div>
);

const CardTitle: React.FC<{
  children: React.ReactNode;
  icon?: React.ReactNode;
}> = ({ children, icon }) => (
  <div className="flex items-center gap-2 mb-4 border-b pb-2 border-gray-100">
    {icon}
    <h3 className="text-lg font-semibold text-gray-800">{children}</h3>
  </div>
);

const PrimaryButton: React.FC<{
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}> = ({ children, onClick, disabled, isLoading }) => (
  <button
    onClick={onClick}
    disabled={disabled || isLoading}
    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white font-semibold text-sm rounded-lg shadow-sm transition-all hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

const SecondaryButton: React.FC<{
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
}> = ({ children, onClick, disabled, isLoading }) => (
  <button
    onClick={onClick}
    disabled={disabled || isLoading}
    className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 text-white font-semibold text-sm rounded-lg shadow-sm transition-all hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
);

const StyledInput: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (
  props
) => (
  <input
    {...props}
    className="w-full border border-gray-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition"
  />
);

const StyledSelect: React.FC<React.SelectHTMLAttributes<HTMLSelectElement>> = (
  props
) => (
  <select
    {...props}
    className="w-full border border-gray-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition"
  />
);

const StyledTextarea: React.FC<
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
> = (props) => (
  <textarea
    {...props}
    className="w-full border border-gray-300 p-2 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition"
  />
);

// --- Main Diagnostic Dashboard Component ---
const DiagnosticDashboard: React.FC = () => {
  // --- State and Logic (UNCHANGED) ---
  const { user } = useSelector((s: RootState) => s.auth);
  const [patientId, setPatientId] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [analysis, setAnalysis] = useState<{
    summary: string;
    alerts: string[];
  } | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<
    Array<{ id: string; fullName?: string; email?: string }>
  >([]);
  const [ordersPatientId, setOrdersPatientId] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [newOrder, setNewOrder] = useState<{
    patientId: string;
    tests: string;
    priority: "normal" | "urgent" | "emergency";
    notes?: string;
  }>({ patientId: "", tests: "", priority: "normal" });
  const [orderStatus, setOrderStatus] = useState<{
    orderId: string;
    status: string;
  }>({ orderId: "", status: "scheduled" });
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slotFilter, setSlotFilter] = useState<{
    modality?: string;
    date?: string;
  }>({});
  const [createSlot, setCreateSlot] = useState<{
    machineId: string;
    modality?: string;
    date: string;
    startTime: string;
    endTime: string;
    capacity: number;
  }>({
    machineId: "",
    modality: "",
    date: "",
    startTime: "",
    endTime: "",
    capacity: 1,
  });
  const [schedulePayload, setSchedulePayload] = useState<{
    orderId: string;
    slotId: string;
  }>({ orderId: "", slotId: "" });
  const [samplePayload, setSamplePayload] = useState<{
    orderId: string;
    testId: string;
    type: string;
    collectionMode: "onsite" | "home";
    address?: string;
  }>({ orderId: "", testId: "", type: "blood", collectionMode: "onsite" });
  const [sampleStatus, setSampleStatus] = useState<{
    sampleId: string;
    status: string;
  }>({ sampleId: "", status: "collected" });
  const [traceCode, setTraceCode] = useState("");
  const [traceResult, setTraceResult] = useState<any>(null);
  const [billingOrderId, setBillingOrderId] = useState("");
  const [bill, setBill] = useState<any>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const setBusy = (key: string, val: boolean) =>
    setLoading((prev) => ({ ...prev, [key]: val }));
  const canDoctor = user?.role === "doctor";
  const canDiagnostic = user?.role === "diagnostic" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  // --- API Handlers (UNCHANGED) ---
  const upload = async () => {
    setBusy("upload", true);
    try {
      await api.post("/diagnostic/reports", { patientId, title, content });
      setNotice({ type: "success", text: "Report uploaded" });
      await loadReports();
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("upload", false);
    }
  };
  const analyze = async () => {
    setBusy("analyze", true);
    try {
      const res = await api.post("/diagnostic/reports/analyze", { content });
      setAnalysis(res.data);
      setNotice({ type: "success", text: "Analysis ready" });
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("analyze", false);
    }
  };
  const loadReports = async () => {
    if (!patientId) return;
    setBusy("loadReports", true);
    try {
      const res = await api.get(`/diagnostic/reports/${patientId}`);
      setReports(res.data);
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("loadReports", false);
    }
  };
  const finalize = async (reportId: string) => {
    setBusy(`finalize:${reportId}`, true);
    try {
      await api.post(`/diagnostic/reports/${reportId}/finalize`);
      setNotice({ type: "success", text: "Report finalized" });
      await loadReports();
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy(`finalize:${reportId}`, false);
    }
  };
  const createOrder = async () => {
    setBusy("createOrder", true);
    try {
      const tests = newOrder.tests
        .split(",")
        .map((t) => ({ type: t.trim() }))
        .filter((t) => t.type);
      await api.post("/diagnostic/orders", {
        patientId: newOrder.patientId,
        tests,
        priority: newOrder.priority,
        notes: newOrder.notes,
      });
      setNotice({ type: "success", text: "Order created" });
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("createOrder", false);
    }
  };
  const loadOrders = async () => {
    if (!ordersPatientId) return;
    setBusy("loadOrders", true);
    try {
      const res = await api.get(
        `/diagnostic/orders/patient/${ordersPatientId}`
      );
      setOrders(res.data);
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("loadOrders", false);
    }
  };
  const updateOrderStatus = async () => {
    setBusy("updateOrder", true);
    try {
      await api.patch(`/diagnostic/orders/${orderStatus.orderId}/status`, {
        status: orderStatus.status,
      });
      setNotice({ type: "success", text: "Order status updated" });
      await loadOrders();
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("updateOrder", false);
    }
  };
  const loadSlots = async () => {
    setBusy("loadSlots", true);
    try {
      const params: Record<string, string> = {};
      if (slotFilter.modality) params.modality = slotFilter.modality;
      if (slotFilter.date) params.date = slotFilter.date;
      const res = await api.get("/diagnostic/slots", { params });
      setSlots(res.data);
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("loadSlots", false);
    }
  };
  const addSlot = async () => {
    setBusy("addSlot", true);
    try {
      await api.post("/diagnostic/slots", createSlot);
      setNotice({ type: "success", text: "Slot created" });
      await loadSlots();
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("addSlot", false);
    }
  };
  const schedule = async () => {
    setBusy("schedule", true);
    try {
      await api.post(`/diagnostic/orders/${schedulePayload.orderId}/schedule`, {
        slotId: schedulePayload.slotId,
      });
      setNotice({ type: "success", text: "Order scheduled" });
      await loadOrders();
      await loadSlots();
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("schedule", false);
    }
  };
  const createSample = async () => {
    setBusy("createSample", true);
    try {
      await api.post("/diagnostic/samples", samplePayload);
      setNotice({ type: "success", text: "Sample created" });
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("createSample", false);
    }
  };
  const setSample = async () => {
    setBusy("setSample", true);
    try {
      await api.patch(`/diagnostic/samples/${sampleStatus.sampleId}/status`, {
        status: sampleStatus.status,
      });
      setNotice({ type: "success", text: "Sample status updated" });
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("setSample", false);
    }
  };
  const traceSample = async () => {
    setBusy("trace", true);
    try {
      const res = await api.get(`/diagnostic/samples/code/${traceCode}/trace`);
      setTraceResult(res.data);
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("trace", false);
    }
  };
  const generateBill = async () => {
    setBusy("genBill", true);
    try {
      await api.post(`/diagnostic/billing/${billingOrderId}/generate`);
      const res = await api.get(`/diagnostic/billing/${billingOrderId}`);
      setBill(res.data);
      setNotice({ type: "success", text: "Bill generated" });
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("genBill", false);
    }
  };
  const getBill = async () => {
    setBusy("getBill", true);
    try {
      const res = await api.get(`/diagnostic/billing/${billingOrderId}`);
      setBill(res.data);
    } catch (e: any) {
      setNotice({ type: "error", text: e.message });
    } finally {
      setBusy("getBill", false);
    }
  };

  // --- Effects (UNCHANGED) ---
  useEffect(() => {
    loadSlots();
  }, []);
  useEffect(() => {
    if (user?.role === "patient" && user?.id) {
      setPatientId((prev) => prev || user.id);
      setOrdersPatientId((prev) => prev || user.id);
    }
  }, [user]);
  const searchPatients = async (q: string) => {
    setPatientQuery(q);
    if (!q || q.length < 2) {
      setPatientResults([]);
      return;
    }
    const res = await api.get("/diagnostic/patients/search", { params: { q } });
    setPatientResults(res.data);
  };
  const choosePatient = (id: string) => {
    setPatientId(id);
    setOrdersPatientId(id);
    setPatientResults([]);
    setPatientQuery("");
  };

  // --- New UI State ---
  const [activeTab, setActiveTab] = useState("reports");
  const tabs = useMemo(
    () => [
      {
        id: "reports",
        title: "Reports",
        icon: <FileText className="h-4 w-4" />,
        visible: true,
      },
      {
        id: "orders",
        title: "Orders",
        icon: <ShoppingCart className="h-4 w-4" />,
        visible: true,
      },
      {
        id: "scheduling",
        title: "Scheduling",
        icon: <CalendarClock className="h-4 w-4" />,
        visible: true,
      },
      {
        id: "samples",
        title: "Samples",
        icon: <FlaskConical className="h-4 w-4" />,
        visible: canDiagnostic,
      },
      {
        id: "billing",
        title: "Billing",
        icon: <CreditCard className="h-4 w-4" />,
        visible: true,
      },
    ],
    [canDiagnostic]
  );

  // --- JSX (THE MAGIC) ---
  return (
    <div className="bg-gray-50/70 p-4 sm:p-6 lg:p-8 min-h-screen font-sans">
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -50, scale: 0.9 }}
            className={`fixed top-5 right-5 z-50 flex items-start gap-3 rounded-lg p-4 shadow-2xl text-sm ${
              notice.type === "success"
                ? "bg-green-600 text-white"
                : notice.type === "error"
                ? "bg-red-600 text-white"
                : "bg-blue-600 text-white"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 />
            ) : notice.type === "error" ? (
              <XCircle />
            ) : (
              <AlertTriangle />
            )}
            <span>{notice.text}</span>
            <button
              onClick={() => setNotice(null)}
              className="opacity-70 hover:opacity-100"
            >
              &times;
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900">
          Diagnostic Center
        </h1>
        <p className="mt-1 text-md text-gray-600">
          Manage reports, orders, scheduling, and billing from one centralized
          hub.
        </p>
      </header>

      {/* Tab Navigation */}
      <div className="bg-white/80 backdrop-blur-sm rounded-lg shadow-sm border border-gray-100 p-2 mb-8 sticky top-4 z-40 flex items-center gap-2 overflow-x-auto">
        {tabs
          .filter((t) => t.visible)
          .map((tab) => (
            <TabButton
              key={tab.id}
              title={tab.title}
              icon={tab.icon}
              isActive={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            />
          ))}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.2 }}
        >
          {/* Render active tab content here */}
          {activeTab === "reports" && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <Card>
                  <CardTitle icon={<User className="h-5 w-5 text-gray-500" />}>
                    Select Patient
                  </CardTitle>
                  <div className="space-y-2">
                    {user?.role === "patient" ? (
                      <StyledInput
                        placeholder="Patient ID"
                        value={patientId}
                        disabled
                      />
                    ) : (
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                        <input
                          className="w-full border border-gray-300 p-2 pl-8 rounded-lg text-sm focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 transition"
                          placeholder="Search Patients..."
                          value={patientQuery}
                          onChange={(e) => searchPatients(e.target.value)}
                        />
                        {patientResults.length > 0 && (
                          <div className="absolute z-10 bg-white border rounded-md w-full max-h-40 overflow-auto shadow-lg mt-1">
                            {patientResults.map((p) => (
                              <button
                                type="button"
                                key={p.id}
                                onClick={() => choosePatient(p.id)}
                                className="w-full text-left px-3 py-2 hover:bg-indigo-50 text-sm flex justify-between items-center"
                              >
                                <span>
                                  {p.fullName || "Unnamed"}{" "}
                                  <em className="text-gray-500 text-xs">
                                    {p.email || "no email"}
                                  </em>
                                </span>
                                <ChevronRight className="h-4 w-4 text-gray-400" />
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <SecondaryButton
                      onClick={loadReports}
                      isLoading={loading.loadReports}
                      disabled={!patientId}
                    >
                      Load Reports
                    </SecondaryButton>
                  </div>
                </Card>
                <Card>
                  <CardTitle
                    icon={<FileText className="h-5 w-5 text-gray-500" />}
                  >
                    Create & Analyze Report
                  </CardTitle>
                  <div className="space-y-3">
                    <StyledInput
                      placeholder="Report Title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                    <StyledTextarea
                      placeholder="Report content (e.g., test results, findings)..."
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      rows={6}
                    />
                    <div className="flex gap-2">
                      {canDiagnostic && (
                        <PrimaryButton
                          onClick={upload}
                          isLoading={loading.upload}
                          disabled={!patientId || !title}
                        >
                          Save Report
                        </PrimaryButton>
                      )}
                      <SecondaryButton
                        onClick={analyze}
                        isLoading={loading.analyze}
                        disabled={!content}
                      >
                        Analyze with AI
                      </SecondaryButton>
                    </div>
                  </div>
                </Card>
              </div>
              <div className="lg:col-span-3 space-y-4">
                {analysis && (
                  <Card>
                    <CardTitle
                      icon={<AiStar className="h-5 w-5 text-purple-500" />}
                    >
                      AI Analysis
                    </CardTitle>
                    <p className="text-sm mb-2 italic text-gray-700">
                      "{analysis.summary}"
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {analysis.alerts.length > 0 ? (
                        analysis.alerts.map((alert, i) => (
                          <span
                            key={i}
                            className="text-xs font-semibold px-2 py-1 bg-amber-100 text-amber-800 rounded-full flex items-center gap-1.5"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {alert}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-gray-500">
                          No critical alerts detected.
                        </span>
                      )}
                    </div>
                  </Card>
                )}
                <Card>
                  <CardTitle
                    icon={<FileCheck className="h-5 w-5 text-gray-500" />}
                  >
                    Existing Reports for Patient
                  </CardTitle>
                  <ul className="space-y-2 max-h-96 overflow-auto">
                    {reports.length > 0 ? (
                      reports.map((r) => (
                        <li
                          key={r.id}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-gray-50"
                        >
                          <div>
                            <span className="font-medium text-gray-800">
                              {r.title}
                            </span>
                            <span className="text-xs text-gray-500 ml-2">
                              {new Date(
                                r.createdAt || Date.now()
                              ).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            {r.finalized ? (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 text-green-800 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                Finalized
                              </span>
                            ) : (
                              canDiagnostic && (
                                <button
                                  onClick={() => finalize(r.id)}
                                  disabled={loading[`finalize:${r.id}`]}
                                  className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-800 text-white rounded-md disabled:opacity-60"
                                >
                                  {loading[`finalize:${r.id}`]
                                    ? "Finalizing..."
                                    : "Finalize"}
                                </button>
                              )
                            )}
                          </div>
                        </li>
                      ))
                    ) : (
                      <p className="text-sm text-center text-gray-500 py-4">
                        No reports found for this patient.
                      </p>
                    )}
                  </ul>
                </Card>
              </div>
            </div>
          )}
          {/* Other tabs would be similarly structured */}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default DiagnosticDashboard;
