import React, { useState, useEffect } from "react";
import { Heart, Search, AlertCircle, User, LogOut, Sliders, ShieldCheck, MapPin, Calendar, HelpCircle, Sun, Moon } from "lucide-react";
import { Donor, SystemSettings, DonationLog } from "./types";
import SearchEngine from "./components/SearchEngine";
import RegistrationForm from "./components/RegistrationForm";
import LoginForm from "./components/LoginForm";
import EmergencyNotices from "./components/EmergencyNotices";
import AdminPanel from "./components/AdminPanel";
import AIChatBot from "./components/AIChatBot";
import { motion, AnimatePresence } from "motion/react";
import ToastNotification, { ToastMessage } from "./components/ToastNotification";

export default function App() {
  const [activeTab, setActiveTab] = useState<"search" | "emergency" | "portal">("search");
  const [session, setSession] = useState<Donor | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [unions, setUnions] = useState<string[]>([
    "হোমনা পৌরসভা", "মাথাভাঙ্গা", "ঘাগুটিয়া", "আছাদপুর", "চন্দনপুর", "ভাষানিয়া", "নিলখী", "ঘারমোড়া", "জয়পুর", "দুলালপুর", "আলগীরচর"
  ]);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      if (saved) return saved === "dark";
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      root.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Profile Edit fields
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editUnion, setEditUnion] = useState("");
  const [editWard, setEditWard] = useState("");
  const [editVillage, setEditVillage] = useState("");
  const [editDonationDate, setEditDonationDate] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editAvailable, setEditAvailable] = useState(true);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateMessage, setUpdateMessage] = useState("");

  // Toast notifications state
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Personal Donation Logs
  const [personalLogs, setPersonalLogs] = useState<DonationLog[]>([]);
  const [personalLogsLoading, setPersonalLogsLoading] = useState(false);

  // Sync personal logs when session changes
  useEffect(() => {
    if (session && session.phoneNumber) {
      const fetchPersonalLogs = async () => {
        setPersonalLogsLoading(true);
        try {
          const res = await fetch(`/api/donation-logs/${session.phoneNumber}`);
          if (res.ok) {
            setPersonalLogs(await res.json());
          }
        } catch (err) {
          console.error("Error fetching personal logs:", err);
        } finally {
          setPersonalLogsLoading(false);
        }
      };
      fetchPersonalLogs();
    } else {
      setPersonalLogs([]);
    }
  }, [session]);

  const addToast = (message: string, type: "success" | "error" | "warning" | "info" = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load custom global settings & unions
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch("/api/settings");
        if (res.ok) {
          const data: SystemSettings = await res.json();
          if (data.unions && data.unions.length > 0) {
            setUnions(data.unions);
          }
          // Set dynamic page title and seo elements
          if (data.metaTitle) {
            document.title = data.metaTitle;
            const ogTitle = document.querySelector('meta[property="og:title"]');
            if (ogTitle) ogTitle.setAttribute("content", data.metaTitle);
          }

          if (data.metaDescription) {
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) metaDesc.setAttribute("content", data.metaDescription);
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute("content", data.metaDescription);
          }

          if (data.googleVerificationCode) {
            const gscMeta = document.getElementById("gsc-meta");
            if (gscMeta) gscMeta.setAttribute("content", data.googleVerificationCode);
          }

          // Set canonical URL dynamically
          const canonicalLink = document.getElementById("canonical-link");
          if (canonicalLink) {
            canonicalLink.setAttribute("href", window.location.href);
          }

          // Dynamically load Google Analytics if configured
          if (data.analyticsCode && !window.hasOwnProperty("gtag_initialized")) {
            // @ts-ignore
            window.gtag_initialized = true;
            
            const script1 = document.createElement("script");
            script1.async = true;
            script1.src = `https://www.googletagmanager.com/gtag/js?id=${data.analyticsCode}`;
            document.head.appendChild(script1);

            const script2 = document.createElement("script");
            script2.type = "text/javascript";
            script2.innerHTML = `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${data.analyticsCode}');
            `;
            document.head.appendChild(script2);
          }
        }
      } catch (err) {
        console.error("Error loading settings:", err);
      }
    };
    loadSettings();

    // Recover session from local storage if exists
    const cached = localStorage.getItem("blood_bank_session");
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        setSession(parsed);
        syncFormFields(parsed);
      } catch (e) {
        localStorage.removeItem("blood_bank_session");
      }
    }
  }, []);

  const syncFormFields = (donor: Donor) => {
    setEditName(donor.fullName);
    setEditPhone(donor.phoneNumber);
    setEditUnion(donor.union);
    setEditWard(donor.ward);
    setEditVillage(donor.village);
    setEditDonationDate(donor.lastDonationDate || "");
    setEditAvailable(donor.available);
  };

  const handleLoginSuccess = (donor: Donor) => {
    setSession(donor);
    syncFormFields(donor);
    localStorage.setItem("blood_bank_session", JSON.stringify(donor));
    if (authMode === "register") {
      addToast(`রক্তদাতা হিসেবে আপনার নিবন্ধন সফল হয়েছে! স্বাগতম, ${donor.fullName}।`, "success");
    } else {
      addToast(`লগইন সফল হয়েছে! স্বাগতম, ${donor.fullName}।`, "success");
    }
    setActiveTab("search"); // Direct to search on login
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem("blood_bank_session");
    addToast("সফলভাবে লগআউট করা হয়েছে।", "info");
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setUpdateMessage("");
    setUpdateLoading(true);

    try {
      const res = await fetch("/api/donor/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneNumber: session.phoneNumber,
          newPhoneNumber: editPhone.trim(),
          fullName: editName.trim(),
          union: editUnion,
          ward: editWard,
          village: editVillage.trim(),
          lastDonationDate: editDonationDate,
          available: editAvailable,
          password: editPassword || undefined
        })
      });

      if (res.ok) {
        const data = await res.json();
        setSession(data.user);
        localStorage.setItem("blood_bank_session", JSON.stringify(data.user));
        setUpdateMessage("আপনার প্রোফাইল তথ্য সফলভাবে আপডেট করা হয়েছে!");
        addToast("আপনার প্রোফাইল তথ্য সফলভাবে আপডেট করা হয়েছে!", "success");
        setEditPassword("");
      } else {
        const data = await res.json();
        setUpdateMessage(data.error || "প্রোফাইল আপডেট করতে সমস্যা হয়েছে।");
        addToast(data.error || "প্রোফাইল আপডেট করতে সমস্যা হয়েছে।", "error");
      }
    } catch (err) {
      setUpdateMessage("সার্ভারে কানেক্ট করতে ব্যর্থ হয়েছে। আবার চেষ্টা করুন।");
      addToast("সার্ভারে কানেক্ট করতে ব্যর্থ হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।", "error");
    } finally {
      setUpdateLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafbfc] dark:bg-[#090b11] text-slate-800 dark:text-slate-200 flex flex-col font-sans selection:bg-red-100 selection:text-red-900 transition-colors duration-300 relative overflow-hidden" id="applet-container">
      
      {/* Background colorful decorative gradients */}
      <div className="glow-bubble top-[-80px] left-[-70px] w-[350px] h-[350px] bg-red-300 dark:bg-rose-950/40 animate-float" />
      <div className="glow-bubble top-[35%] right-[-100px] w-[450px] h-[450px] bg-amber-200 dark:bg-amber-950/20 animate-float-delayed" />
      <div className="glow-bubble bottom-[-100px] left-[10%] w-[400px] h-[400px] bg-pink-300 dark:bg-indigo-950/30 animate-float" />
      
      {/* Dynamic Header */}
      <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md sticky top-0 z-40 transition-colors duration-300 border-b border-slate-100 dark:border-slate-850 shadow-xs after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2.5px] after:bg-gradient-to-r after:from-red-600 after:via-pink-500 after:to-amber-500">
        <div className="max-w-5xl mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-white rounded-xl flex items-center justify-center shadow-lg hover:shadow-red-500/20 shadow-red-500/10 shrink-0 transition-all duration-300 hover:scale-105">
              <Heart className="w-6 h-6 fill-current animate-pulse" />
            </div>
            <div>
              <h1 className="font-extrabold text-base md:text-lg tracking-tight text-slate-900 dark:text-white leading-none flex items-center gap-1.5 Bengali-Title">
                কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক
              </h1>
              <span className="text-[10px] md:text-xs text-transparent bg-clip-text bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 dark:from-red-500 dark:via-rose-500 dark:to-amber-500 font-bold uppercase tracking-wider block mt-1">হোমনা উপজেলা ব্লাড ডোনার ডাটাবেজ</span>
            </div>
          </div>

          {/* Quick Tab Select Controls or Session status */}
          <div className="flex items-center gap-2">
            {/* Theme switcher toggle button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-650 dark:text-slate-300 p-2.5 rounded-xl transition-colors cursor-pointer"
              title={darkMode ? "লাইট মোড চালু করুন" : "ডার্ক মোড চালু করুন"}
            >
              {darkMode ? (
                <Sun className="w-4.5 h-4.5 text-amber-550 fill-amber-550" />
              ) : (
                <Moon className="w-4.5 h-4.5 text-slate-600" />
              )}
            </button>

            {session ? (
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-red-50/50 to-amber-50/50 dark:from-red-950/20 dark:to-amber-950/10 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-305 border border-red-100/50 dark:border-red-900/30">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                <span>{session.fullName} ({session.bloodGroup})</span>
              </div>
            ) : null}
            
            {session && (
              <button
                onClick={handleLogout}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 text-slate-650 dark:text-slate-400 p-2.5 rounded-xl transition-colors cursor-pointer"
                title="লগআউট করুন"
              >
                <LogOut className="w-4.5 h-4.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Layout */}
      <main className="flex-grow max-w-5xl w-full mx-auto p-4 md:p-6 space-y-6 relative z-10">
        
        {/* Navigation Tabs Bar */}
        <div className="flex bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-200/80 dark:border-slate-800 p-1.5 shadow-sm relative overflow-hidden transition-colors duration-200">
          <button
            onClick={() => setActiveTab("search")}
            className="flex-1 py-3 text-xs md:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer relative"
          >
            {activeTab === "search" && (
              <motion.div
                layoutId="activeTabBg"
                className="absolute inset-0 bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 rounded-xl shadow-lg"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className={`flex items-center gap-1.5 relative z-10 transition-colors duration-200 ${activeTab === "search" ? "text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}>
              <Search className="w-4 h-4" />
              রক্তদাতা খুঁজুন (ডোনার সার্চ)
            </span>
          </button>
          <button
            onClick={() => setActiveTab("emergency")}
            className="flex-1 py-3 text-xs md:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer relative"
          >
            {activeTab === "emergency" && (
              <motion.div
                layoutId="activeTabBg"
                className="absolute inset-0 bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 rounded-xl shadow-lg"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className={`flex items-center gap-1.5 relative z-10 transition-colors duration-200 ${activeTab === "emergency" ? "text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}>
              <AlertCircle className="w-4 h-4" />
              জরুরি রক্তের রিকোয়েস্ট
            </span>
          </button>
          <button
            onClick={() => setActiveTab("portal")}
            className="flex-1 py-3 text-xs md:text-sm font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer relative"
          >
            {activeTab === "portal" && (
              <motion.div
                layoutId="activeTabBg"
                className="absolute inset-0 bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 rounded-xl shadow-lg"
                transition={{ type: "spring", stiffness: 350, damping: 30 }}
              />
            )}
            <span className={`flex items-center gap-1.5 relative z-10 transition-colors duration-200 ${activeTab === "portal" ? "text-white" : "text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"}`}>
              <User className="w-4 h-4" />
              {session ? (session.role === "admin" ? "অ্যাডমিন প্যানেল" : "আমার প্রোফাইল") : "রেজিস্ট্রেশন / লগইন"}
            </span>
          </button>
        </div>

        {/* Tab Contents Switching panels with smooth entry and exit transitions */}
        <AnimatePresence mode="wait">
          {activeTab === "search" && (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <SearchEngine unions={unions} />
            </motion.div>
          )}

          {activeTab === "emergency" && (
            <motion.div
              key="emergency"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              <EmergencyNotices isAdmin={session?.role === "admin"} session={session} />
            </motion.div>
          )}

          {activeTab === "portal" && (
            <motion.div
              key="portal"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {!session ? (
                // Auth Select
                <div>
                  {authMode === "login" ? (
                    <LoginForm
                      onSuccess={handleLoginSuccess}
                      onToggleRegister={() => setAuthMode("register")}
                    />
                  ) : (
                    <RegistrationForm
                      unions={unions}
                      onSuccess={handleLoginSuccess}
                      onToggleLogin={() => setAuthMode("login")}
                    />
                  )}
                </div>
              ) : session.role === "admin" ? (
                // Super Admin Dashboard Panel
                <div className="space-y-6">
                  {/* Admin Welcome Banner */}
                  <div className="bg-slate-900 dark:bg-slate-950 text-slate-100 rounded-3xl p-6 shadow-md md:flex items-center justify-between gap-6 transition-colors duration-200">
                    <div>
                      <h2 className="text-xl font-bold font-sans flex items-center gap-2">
                        <ShieldCheck className="w-6 h-6 text-red-500 fill-red-500/20" />
                        স্বাগতম অ্যাডমিন প্যানেল!
                      </h2>
                      <p className="text-xs text-slate-400 mt-1">রক্তদাতা ও সিস্টেম ডেটা নিয়ন্ত্রণ এবং পর্যবেক্ষণ করুন।</p>
                    </div>
                  </div>
                  <AdminPanel unions={unions} onUpdateUnions={setUnions} />
                </div>
              ) : (
                // Regular Donor Personal Profile Panel
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 max-w-2xl mx-auto p-6 md:p-8 transition-colors duration-200">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-slate-150 dark:border-slate-800 mb-6">
                    <div className="flex items-center gap-3 text-center sm:text-left">
                      <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-550 font-extrabold text-lg flex items-center justify-center border border-red-100 dark:border-red-900/50 shadow-sm animate-pulse">
                        {session.bloodGroup}
                      </div>
                      <div>
                        <h2 className="font-bold text-slate-800 dark:text-white text-lg">{session.fullName}</h2>
                        <p className="text-xs text-slate-400 dark:text-slate-500">ব্যক্তিগত ডোনার প্রোফাইল প্যানেল</p>
                      </div>
                    </div>

                    {session.phoneNumber === "01912345678" && (
                       <button
                         onClick={() => {
                           // Swap role to Admin panel easily for demo testing
                           setSession({ ...session, role: "admin" });
                         }}
                         className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-xl text-xs flex items-center gap-1 transition-all cursor-pointer"
                       >
                         <Sliders className="w-4 h-4" />
                         অ্যাডমিন ড্যাশবোর্ড দেখুন
                       </button>
                    )}
                  </div>

                  {updateMessage && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-400 text-xs py-3 px-4 rounded-xl mb-6">
                      {updateMessage}
                    </div>
                  )}

                  <form onSubmit={handleUpdateProfile} className="space-y-5 text-xs">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      
                      {/* Name */}
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">পূর্ণ নাম</label>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                          required
                        />
                      </div>

                      {/* Mobile: Editable telephone number */}
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">মোবাইল নম্বর (১১ ডিজিট)</label>
                        <input
                          type="tel"
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="উদা: 01712345678"
                          className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 font-mono"
                          required
                        />
                      </div>

                      {/* Blood Group: Display only badge representing system immutability */}
                      <div>
                        <label className="block font-semibold text-slate-400 dark:text-slate-500 mb-1">রক্তের গ্রুপ (ফিক্সড)</label>
                        <div className="w-full text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border text-sm border-slate-200 dark:border-slate-805 rounded-xl px-3 py-2 font-bold select-none">
                          {session.bloodGroup} গ্রুপ
                        </div>
                      </div>

                      {/* Change Password option */}
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">পাসওয়ার্ড পরিবর্তন (ফাঁকা রাখলে আগেরটি থাকবে)</label>
                        <input
                          type="password"
                          value={editPassword}
                          onChange={(e) => setEditPassword(e.target.value)}
                          placeholder="নতুন পাসওয়ার্ড লিখুন"
                          className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>

                      <div className="md:col-span-2 border-t border-slate-150 dark:border-slate-800 pt-3">
                        <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm flex items-center gap-1 mb-2">
                          <MapPin className="w-4 h-4 text-red-600 dark:text-red-550" />
                          ঠিকানা পরিবর্তন
                        </h4>
                      </div>

                      {/* Union dropdown */}
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">ইউনিয়ন / পৌরসভা</label>
                        <select
                          value={editUnion}
                          onChange={(e) => setEditUnion(e.target.value)}
                          className="w-full text-slate-850 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          {unions.map(u => (
                            <option key={u} value={u}>{u}</option>
                          ))}
                        </select>
                      </div>

                      {/* Ward number */}
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">ওয়ার্ড নম্বর</label>
                        <select
                          value={editWard}
                          onChange={(e) => setEditWard(e.target.value)}
                          className="w-full text-slate-850 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(w => (
                            <option key={w} value={w.toString()}>{w} নম্বর ওয়ার্ড</option>
                          ))}
                        </select>
                      </div>

                      {/* Village */}
                      <div className="md:col-span-2">
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">গ্রাম / মহল্লা</label>
                        <input
                          type="text"
                          value={editVillage}
                          onChange={(e) => setEditVillage(e.target.value)}
                          className="w-full text-slate-850 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                          required
                        />
                      </div>

                      <div className="md:col-span-2 border-t border-slate-100 dark:border-slate-800 pt-3">
                        <h4 className="font-bold text-slate-700 dark:text-slate-300 text-sm flex items-center gap-1 mb-2">
                          <Calendar className="w-4 h-4 text-emerald-500 dark:text-emerald-450" />
                          রক্তদানের সময়কাল সেটিংস
                        </h4>
                      </div>

                      {/* Last donation date input */}
                      <div className="md:col-span-2">
                        <label className="block font-semibold text-slate-700 dark:text-slate-350 mb-1">সর্বশেষ রক্তদানের তারিখ</label>
                        <input
                          type="date"
                          value={editDonationDate}
                          onChange={(e) => setEditDonationDate(e.target.value)}
                          className="w-full text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800 text-sm px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500"
                        />
                      </div>

                    </div>

                    {/* Manual Toggle Switch */}
                    <div className="bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-805 p-4 rounded-xl flex items-center justify-between gap-3 mt-4">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">আইডি স্ট্যাটাস (Availability Toggle)</span>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">বন্ধ রাখলে অনুসন্ধান ফলাফল থেকে আপনার নাম্বার হাইড থাকবে।</span>
                      </div>
                      <div>
                        <button
                          type="button"
                          onClick={() => setEditAvailable(!editAvailable)}
                          className={`font-semibold text-[10px] px-3.5 py-1.5 rounded-full border transition-all cursor-pointer ${
                            editAvailable
                              ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-450 border-emerald-200 dark:border-emerald-900/40"
                              : "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 border-red-200 dark:border-red-900/40"
                          }`}
                        >
                          {editAvailable ? "আমি এখন রক্ত দিতে প্রস্তুত" : "আমি এখন প্রস্তুত নই"}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={updateLoading}
                      className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-xl shadow transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
                    >
                      {updateLoading ? (
                        <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                      ) : (
                        "প্রোফাইলের পরিবর্তনগুলো সংরক্ষণ করুন"
                      )}
                    </button>
                  </form>

                  {/* --- Personal Donation History Logs --- */}
                  <div className="mt-8 border-t border-slate-150 dark:border-slate-800 pt-6 text-xs">
                    <h3 className="font-bold text-slate-800 dark:text-white text-sm mb-1 flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-red-600 dark:text-red-540 fill-red-500/10" />
                      আপনার রক্তদানের ইতিহাস (Your Donation History)
                    </h3>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mb-4">
                      অ্যাডমিন কর্তৃক সংরক্ষিত ও অনুমোদিত আপনার সকল ঐতিহাসিক রক্তদান রেকর্ডসমূহ।
                    </p>

                    {personalLogsLoading ? (
                      <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900/40 rounded-2xl animate-pulse">
                        ইতিহাস লোড করা হচ্ছে...
                      </div>
                    ) : personalLogs.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/20 dark:bg-slate-900/10">
                        আপনার কোনো পূর্ববর্তী রক্তদান সম্পন্ন হবার লগ এখনো রেকর্ড করা হয়নি।
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {personalLogs.map((log) => (
                          <div
                            key={log.id}
                            className="bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-805 p-4 rounded-2xl flex flex-col sm:flex-row justify-between sm:items-center gap-3 transition-colors hover:bg-slate-100/30 text-xs"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-850 dark:text-slate-100 font-sans">
                                  {log.donationDate}
                                </span>
                                <span className="bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 font-black rounded px-2 py-0.5 text-[9px] border border-red-100 dark:border-red-900/40">
                                  {log.bagsCount} ব্যাগ
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-550 dark:text-slate-400">
                                {log.patientName && <span>রোগী: <strong className="text-slate-700 dark:text-slate-200">{log.patientName}</strong></span>}
                                {log.location && <span className="block mt-0.5">স্থান: {log.location}</span>}
                              </div>
                            </div>
                            {log.details && (
                              <div className="sm:max-w-xs text-left sm:text-right text-[10px] text-slate-400 dark:text-slate-550 italic leading-normal">
                                "{log.details}"
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating assistant */}
      <AIChatBot />

      {/* Footer Info */}
      <footer className="bg-slate-950 text-slate-400 py-8 border-t border-slate-900 mt-12 text-center text-xs space-y-3 font-sans">
        <p className="font-medium text-slate-300">
          © {new Date().getFullYear()} কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক ও কল্যাণ ট্রাস্ট। কপিরাইট সংরক্ষিত।
        </p>
        <p className="text-[10px] text-slate-500 max-w-md mx-auto leading-relaxed">
          হোমনা উপজেলা এবং এর আশেপাশের এলাকার রক্তদাতাদের নিখুঁত ডাটাবেজ। রক্তদানে বাঁচুক প্রাণ, আমাদের স্বপ্ন হোক হাসিমাখা বাংলাদেশ।
        </p>
        <div className="flex justify-center gap-4 text-[10px] text-red-600 font-bold pt-1.5">
          <button onClick={() => setActiveTab("search")} className="hover:underline cursor-pointer">অনুসন্ধান</button>
          <span>•</span>
          <button onClick={() => setActiveTab("emergency")} className="hover:underline cursor-pointer">জরুরি পোস্ট</button>
          <span>•</span>
          <button onClick={() => setActiveTab("portal")} className="hover:underline cursor-pointer">নিবন্ধন করুন</button>
        </div>
      </footer>

      {/* Animated Toast Notifier system */}
      <ToastNotification toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
