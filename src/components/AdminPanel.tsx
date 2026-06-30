import React, { useState, useEffect } from "react";
import { Users, ShieldCheck, Heart, UserPlus, Sliders, Globe, Plus, Trash2, Edit2, ShieldAlert, CheckCircle, Save, Settings, AlertTriangle, BadgeCheck, ClipboardList, BookOpen, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Donor, AdminStats, SystemSettings, DonationLog } from "../types";

interface AdminPanelProps {
  unions: string[];
  onUpdateUnions: (updatedUnions: string[]) => void;
}

export default function AdminPanel({ unions, onUpdateUnions }: AdminPanelProps) {
  // Stats state
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Donors management
  const [donors, setDonors] = useState<Donor[]>([]);
  const [donorsLoading, setDonorsLoading] = useState(true);
  const [editingDonor, setEditingDonor] = useState<Donor | null>(null);
  const [originalPhone, setOriginalPhone] = useState("");

  // Custom confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm: (() => void) | (() => Promise<void>);
  }>({
    isOpen: false,
    title: "",
    description: "",
    confirmText: "হ্যাঁ, নিশ্চিত করুন",
    cancelText: "না, বাতিল করুন",
    onConfirm: () => {},
  });

  // SEO & settings
  const [settings, setSettings] = useState<SystemSettings>({
    metaTitle: "",
    metaDescription: "",
    googleVerificationCode: "",
    analyticsCode: "",
    unions: []
  });
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [settingsSaving, setSettingsSaving] = useState(false);

  // New union text form
  const [newUnion, setNewUnion] = useState("");

  // Bulk / individual donor addition states
  const [bName, setBName] = useState("");
  const [bBloodGroup, setBBloodGroup] = useState("O+");
  const [bPhone, setBPhone] = useState("");
  const [bUnion, setBUnion] = useState(unions[0] || "");
  const [bWard, setBWard] = useState("১");
  const [bVillage, setBVillage] = useState("");
  const [bLastDonation, setBLastDonation] = useState("");
  const [bPassword, setBPassword] = useState("123456");

  const [bulkQueue, setBulkQueue] = useState<any[]>([]);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkFeedback, setBulkFeedback] = useState<{
    successCount: number;
    errors: string[];
  } | null>(null);

  // Donation Logs states
  const [logs, setLogs] = useState<DonationLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [selectedDonorPhone, setSelectedDonorPhone] = useState("");
  const [logDate, setLogDate] = useState(new Date().toISOString().substring(0, 10));
  const [logBags, setLogBags] = useState(1);
  const [logPatient, setLogPatient] = useState("");
  const [logLocation, setLogLocation] = useState("");
  const [logDetails, setLogDetails] = useState("");
  const [logSubmitting, setLogSubmitting] = useState(false);
  const [logSearchQuery, setLogSearchQuery] = useState("");

  // Password reset states
  const [passwordResets, setPasswordResets] = useState<any[]>([]);
  const [passwordResetsLoading, setPasswordResetsLoading] = useState(false);
  const [resetsUpdating, setResetsUpdating] = useState<string | null>(null);

  // Sync default union value when loaded
  useEffect(() => {
    if (unions.length > 0 && !bUnion) {
      setBUnion(unions[0]);
    }
  }, [unions]);

  const fetchPasswordResets = async () => {
    setPasswordResetsLoading(true);
    try {
      const res = await fetch("/api/admin/password-resets");
      if (res.ok) {
        setPasswordResets(await res.json());
      }
    } catch (err) {
      console.error("Error fetching password resets:", err);
    } finally {
      setPasswordResetsLoading(false);
    }
  };

  const handleResetPassword = async (phone: string) => {
    setConfirmModal({
      isOpen: true,
      title: "পাসওয়ার্ড ডিফল্ট করার নিশ্চিতকরণ",
      description: `আপনি কি নিশ্চিতভাবে এই ব্যবহারকারীর (${phone}) পাসওয়ার্ড ডিফল্ট (123456) করতে চান? সে পরবর্তীতে এই ডিফল্ট পাসওয়ার্ড দিয়ে লগইন করে নিজের প্রোফাইল থেকে নতুন পাসওয়ার্ড সেট করে নিতে পারবে।`,
      confirmText: "হ্যাঁ, রিসেট করুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: async () => {
        setResetsUpdating(phone);
        try {
          const res = await fetch(`/api/admin/password-resets/${phone}/reset`, {
            method: "POST"
          });
          if (res.ok) {
            alert(`মোবাইল নম্বর ${phone}-এর পাসওয়ার্ড সফলভাবে ডিফল্ট '123456'-এ রিসেট করা হয়েছে!`);
            // Update local state is done in fetchAllAdminData, but let's pre-update Status
            setPasswordResets(prev => prev.map(r => r.phoneNumber === phone ? { ...r, status: "completed" } : r));
            fetchAllAdminData();
          } else {
            const data = await res.json().catch(() => ({}));
            alert(`ত্রুটি: ${data.error || "রিসেট করা যায়নি"}`);
          }
        } catch (err) {
          console.error(err);
          alert("পাসওয়ার্ড রিসেট করার সময় নেটওয়ার্ক সমস্যা হয়েছে।");
        } finally {
          setResetsUpdating(null);
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  const handleDeletePasswordReset = async (phone: string) => {
    setConfirmModal({
      isOpen: true,
      title: "অনুরোধটি মুছে ফেলার নিশ্চিতকরণ",
      description: `আপনি কি পাসওয়ার্ড রিসেটের এই অনুরোধটি সিস্টেম থেকে মুছে ফেলতে চান?`,
      confirmText: "হ্যাঁ, মুছে ফেলুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: async () => {
        setResetsUpdating(phone);
        try {
          const res = await fetch(`/api/admin/password-resets/${phone}`, {
            method: "DELETE"
          });
          if (res.ok) {
            setPasswordResets(prev => prev.filter(r => r.phoneNumber !== phone));
            alert("পাসওয়ার্ড রিসেট অনুরোধটি সফলভাবে মুছে ফেলা হয়েছে!");
          } else {
            alert("অনুরোধ মুছে ফেলা সম্ভব হয়নি।");
          }
        } catch (err) {
          console.error(err);
          alert("অনুরোধ ডিলিট করার সময় টেকনিক্যাল সমস্যা হয়েছে।");
        } finally {
          setResetsUpdating(null);
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Fetch all Admin data
  const fetchAllAdminData = async () => {
    setStatsLoading(true);
    setDonorsLoading(true);
    setSettingsLoading(true);
    setLogsLoading(true);

    try {
      // 1. Stats
      const statsRes = await fetch("/api/admin/stats");
      if (statsRes.ok) {
        setStats(await statsRes.json());
      }

      // 2. Donors
      const donorsRes = await fetch("/api/admin/donors");
      if (donorsRes.ok) {
        setDonors(await donorsRes.json());
      }

      // 3. Settings
      const settingsRes = await fetch("/api/settings");
      if (settingsRes.ok) {
        const setJson = await settingsRes.json();
        setSettings(setJson);
      }

      // 4. Donation Logs
      const logsRes = await fetch("/api/admin/donation-logs");
      if (logsRes.ok) {
        setLogs(await logsRes.json());
      }

      // 5. Password Reset Requests
      await fetchPasswordResets();
    } catch (err) {
      console.error("Critical error loading admin data:", err);
    } finally {
      setStatsLoading(false);
      setDonorsLoading(false);
      setSettingsLoading(false);
      setLogsLoading(false);
    }
  };

  // Add donation log
  const handleAddDonationLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDonorPhone) {
      alert("অনুগ্রহ করে একজন রক্তদাতা সিলেক্ট করুন!");
      return;
    }
    if (!logDate) {
      alert("রক্তদানের তারিখ অবশ্যই নির্ধারণ করুন!");
      return;
    }

    setLogSubmitting(true);
    try {
      const res = await fetch("/api/admin/donation-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          donorPhone: selectedDonorPhone,
          donationDate: logDate,
          bagsCount: logBags,
          patientName: logPatient.trim(),
          location: logLocation.trim(),
          details: logDetails.trim()
        })
      });

      if (res.ok) {
        alert("রক্তদান লগ সফলভাবে ডাটাবেজে রেকর্ড করা হয়েছে!");
        setSelectedDonorPhone("");
        setLogBags(1);
        setLogPatient("");
        setLogLocation("");
        setLogDetails("");
        setLogDate(new Date().toISOString().substring(0, 10));
        // Reload all data
        fetchAllAdminData();
      } else {
        const errData = await res.json();
        alert(`রেকর্ড সেভ করতে ব্যর্থ হয়েছে: ${errData.error || ""}`);
      }
    } catch (err) {
      console.error(err);
      alert("টেকনিক্যাল ত্রুটির কারণে রিকোয়েস্ট ব্যর্থ হয়েছে।");
    } finally {
      setLogSubmitting(false);
    }
  };

  // Delete log handler
  const handleDeleteLog = (logId: string) => {
    setConfirmModal({
      isOpen: true,
      title: "রক্তদান রেকর্ড সম্পূর্ণ মুছে ফেলার নিশ্চিতকরণ",
      description: "আপনি কি নিশ্চিতভাবে এই রক্তদান রেকর্ড লগ চিরতরে মুছে ফেলতে চান? এটি আর কোনোভাবেই ফিরিয়ে আনা যাবে না!",
      confirmText: "হ্যাঁ, মুছে ফেলুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/donation-logs/${logId}`, {
            method: "DELETE"
          });
          if (res.ok) {
            setLogs(prev => prev.filter(l => l.id !== logId));
            alert("রেকর্ডটি সফলভাবে মুছে ফেলা হয়েছে!");
          } else {
            alert("রেকর্ড মুছতে সমস্যা হয়েছে।");
          }
        } catch (err) {
          console.error(err);
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  useEffect(() => {
    fetchAllAdminData();
  }, []);

  // Update System Settings (SEO & Unions)
  const handleSaveSettings = async (updatedSettings: SystemSettings) => {
    setSettingsSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedSettings)
      });
      if (res.ok) {
        setSettings(updatedSettings);
        onUpdateUnions(updatedSettings.unions);
        alert("ওয়েব সেটিংস এবং এলাকা তালিকা সফলভাবে সংরক্ষণ করা হয়েছে!");
      } else {
        alert("ওয়েবসাইট সেটিংস সংরক্ষণ করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error("Error saving settings:", err);
    } finally {
      setSettingsSaving(false);
    }
  };

  // Add a new union
  const handleAddUnion = () => {
    const term = newUnion.trim();
    if (!term) return;
    if (unions.includes(term)) {
      alert("এই ইউনিয়নটি ইতোমধ্যেই তালিকায় আছে!");
      return;
    }
    const list = [...unions, term];
    setNewUnion("");
    handleSaveSettings({ ...settings, unions: list });
  };

  // Remove a union
  const handleRemoveUnion = (uName: string) => {
    setConfirmModal({
      isOpen: true,
      title: "ইউনিয়ন/এলাকা মুছে ফেলার নিশ্চিতকরণ",
      description: `আপনি কি নিশ্চিতভাবে "${uName}" তালিকা থেকে মুছে ফেলতে চান?`,
      confirmText: "হ্যাঁ, মুছে ফেলুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: () => {
        const list = unions.filter(u => u !== uName);
        handleSaveSettings({ ...settings, unions: list });
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      }
    });
  };

  // Toggle dynamic donor block state
  const handleToggleBlockDonor = async (phi: string, isNowBlocked: boolean) => {
    setConfirmModal({
      isOpen: true,
      title: isNowBlocked ? "অ্যাকাউন্ট ব্লক করার নিশ্চিতকরণ" : "অ্যাকাউন্ট সক্রিয় করার নিশ্চিতকরণ",
      description: `আপনি কি এই দাতার অ্যাকাউন্টটি ${isNowBlocked ? "ব্লক" : "সক্রিয়"} করতে চান?`,
      confirmText: isNowBlocked ? "হ্যাঁ, ব্লক করুন" : "হ্যাঁ, সক্রিয় করুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/donors/${phi}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isBlocked: isNowBlocked })
          });
          if (res.ok) {
            setDonors(donors.map(d => d.phoneNumber === phi ? { ...d, isBlocked: isNowBlocked } : d));
            // Refresh statistics
            const statsRes = await fetch("/api/admin/stats");
            if (statsRes.ok) setStats(await statsRes.json());
          }
        } catch (err) {
          console.error("Error changing blocked state:", err);
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Toggle dynamic donor verification state
  const handleToggleVerifyDonor = async (phi: string, isNowVerified: boolean) => {
    try {
      const res = await fetch(`/api/admin/donors/${phi}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVerified: isNowVerified })
      });
      if (res.ok) {
        setDonors(prevDonors => prevDonors.map(d => d.phoneNumber === phi ? { ...d, isVerified: isNowVerified } : d));
        // Refresh statistics
        const statsRes = await fetch("/api/admin/stats");
        if (statsRes.ok) setStats(await statsRes.json());
      }
    } catch (err) {
      console.error("Error changing verified state:", err);
    }
  };

  // Delete Donor Account entirely
  const handleDeleteDonor = async (phi: string) => {
    setConfirmModal({
      isOpen: true,
      title: "ডোনার প্রোফাইল সম্পূর্ণ মুছে ফেলার নিশ্চিতকরণ",
      description: "আপনি কি নিশ্চিতভাবে এই ডোনারের প্রোফাইল সম্পূর্ণ মুছে ফেলতে চান? এটি আর ফিরিয়ে আনা যাবে না!",
      confirmText: "হ্যাঁ, মুছে ফেলুন",
      cancelText: "না, বাতিল করুন",
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/donors/${phi}`, {
            method: "DELETE"
          });
          if (res.ok) {
            setDonors(donors.filter(d => d.phoneNumber !== phi));
            // Refresh statistics
            const statsRes = await fetch("/api/admin/stats");
            if (statsRes.ok) setStats(await statsRes.json());
          }
        } catch (err) {
          console.error("Error deleting donor:", err);
        } finally {
          setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        }
      }
    });
  };

  // Handle donor edit submission
  const handleSaveEditDonor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDonor) return;

    try {
      const res = await fetch(`/api/admin/donors/${originalPhone}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingDonor)
      });
      if (res.ok) {
        setDonors(donors.map(d => d.phoneNumber === originalPhone ? editingDonor : d));
        setEditingDonor(null);
        // Refresh statistics
        const statsRes = await fetch("/api/admin/stats");
        if (statsRes.ok) setStats(await statsRes.json());
        alert("দাতার তথ্য সফলভাবে আপডেট করা হয়েছে!");
      } else {
        const errorData = await res.json();
        alert(errorData.error || "তথ্য সংরক্ষণ করা যায়নি।");
      }
    } catch (err) {
      console.error("Error updating donor:", err);
    }
  };

  // Add individual typed donor to bulk preparation queue
  const handleAddToQueue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bName.trim() || !bPhone.trim() || !bVillage.trim()) {
      alert("নাম, মোবাইল নম্বর এবং গ্রাম অবশ্যই পূরণ করতে হবে!");
      return;
    }

    const cleanPhone = bPhone.trim();
    const phoneRegex = /^(01[3-9]\d{8})$/;
    if (!phoneRegex.test(cleanPhone)) {
      alert("সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)!");
      return;
    }

    // Check if duplicate in active list
    if (donors.some(d => d.phoneNumber === cleanPhone)) {
      alert("এই নম্বরটি ইতোমধ্যে মূল রক্তদাতার তালিকায় নিবন্ধিত আছে!");
      return;
    }

    // Check duplicate in bulk queue
    if (bulkQueue.some(item => item.phoneNumber === cleanPhone)) {
      alert("এই নম্বরটি ইতোমধ্যে আপনার এই প্রস্তুতকৃত তালিকায় যুক্ত করা হয়েছে!");
      return;
    }

    const newItem = {
      fullName: bName.trim(),
      bloodGroup: bBloodGroup,
      phoneNumber: cleanPhone,
      union: bUnion || (unions[0] || "হোমনা পৌরসভা"),
      ward: bWard,
      village: bVillage.trim(),
      lastDonationDate: bLastDonation,
      password: bPassword || "123456"
    };

    setBulkQueue([...bulkQueue, newItem]);
    
    // Reset specific text fields for fast continuous entry of other donors
    setBName("");
    setBPhone("");
    setBVillage("");
    setBLastDonation("");
    setBulkFeedback(null);
  };

  // Immediate registration of ONE donor (Save Instantly)
  const handleSaveImmediately = async () => {
    if (!bName.trim() || !bPhone.trim() || !bVillage.trim()) {
      alert("নাম, মোবাইল নম্বর এবং গ্রাম অবশ্যই পূরণ করতে হবে!");
      return;
    }

    const cleanPhone = bPhone.trim();
    const phoneRegex = /^(01[3-9]\d{8})$/;
    if (!phoneRegex.test(cleanPhone)) {
      alert("সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)!");
      return;
    }

    if (donors.some(d => d.phoneNumber === cleanPhone)) {
      alert("এই নম্বরটি ইতোমধ্যে মূল রক্তদাতার তালিকায় নিবন্ধিত রয়েছে!");
      return;
    }

    setBulkSubmitting(true);
    setBulkFeedback(null);

    const singleDonor = {
      fullName: bName.trim(),
      bloodGroup: bBloodGroup,
      phoneNumber: cleanPhone,
      union: bUnion || (unions[0] || "হোমনা পৌরসভা"),
      ward: bWard,
      village: bVillage.trim(),
      lastDonationDate: bLastDonation,
      password: bPassword || "123456"
    };

    try {
      const res = await fetch("/api/admin/donors/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donors: [singleDonor] })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.successCount > 0) {
          alert(`রক্তদাতা "${singleDonor.fullName}" সফলভাবে সরাসরি যুক্ত করা হয়েছে!`);
          // Flush fields completely
          setBName("");
          setBPhone("");
          setBVillage("");
          setBLastDonation("");
          // Reload dashboard & donor listings
          fetchAllAdminData();
        } else {
          alert(`ত্রূতি: ${data.errors.join("\n")}`);
        }
      } else {
        alert("সংরক্ষণ করতে নেটওয়ার্ক সমস্যা হয়েছে।");
      }
    } catch (err) {
      console.error(err);
      alert("রক্তদাতা যুক্ত করার সময় কোনো টেকনিক্যাল ত্রুটি হয়েছে।");
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Submit all prepared donors in bulk queue to database
  const handleSubmitQueue = async () => {
    if (bulkQueue.length === 0) return;
    setBulkSubmitting(true);
    setBulkFeedback(null);

    try {
      const res = await fetch("/api/admin/donors/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donors: bulkQueue })
      });

      if (res.ok) {
        const data = await res.json();
        setBulkFeedback({
          successCount: data.successCount,
          errors: data.errors
        });

        if (data.successCount > 0) {
          fetchAllAdminData();
        }

        if (data.errors.length === 0) {
          setBulkQueue([]);
          alert(`প্রস্তুতকৃত সকল (${data.successCount} জন) রক্তদাতা সফলভাবে ডাটাবেজে বাল্ক সেভ করা হয়েছে!`);
        } else if (data.successCount > 0) {
          // Clear successes from list by finding successful names/phones or simply clearing queue
          setBulkQueue([]);
          alert(`আংশিক সফল: ${data.successCount} জন রক্তদাতা সংরক্ষিত হয়েছে। ভুল বা ডুপ্লিকেট থাকার কারণে ${data.errors.length} টি এডিটিং বাতিল করা হয়েছে। নিচের ত্রুটি তালিকা দেখুন।`);
        } else {
          alert(`একটিও ডাটা সংরক্ষণ করা সম্ভব হয়নি। অনুগ্রহ করে নিচে ত্রুটির সাধারণ কারণগুলোর তালিকা দেখুন।`);
        }
      } else {
        alert("সার্ভার ইন্টিগ্রেশন ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      console.error(err);
      alert("রক্তদাতাদের বাল্ক আপলোড করার সময় কোনো নেটওয়ার্ক সমস্যা হয়েছে।");
    } finally {
      setBulkSubmitting(false);
    }
  };

  // Remove single enqueued donor before submitting
  const handleRemoveFromQueue = (index: number) => {
    setBulkQueue(bulkQueue.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-8" id="admin-panel-section">
      
      {/* 1. Dashboard Statistics Cards */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-1.5">
          <Settings className="w-5 h-5 text-red-600 animate-spin-slow" />
          কালিপুর অ্যাডমিন ড্যাশবোর্ড
        </h2>

        {statsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
            ))}
          </div>
        ) : stats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {/* Metric 1 */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-red-100/50 text-red-600 rounded-xl">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">মোট নিবন্ধিত রক্তদাতা</span>
                <span className="text-2xl font-black text-slate-800">{stats.totalDonors} জন</span>
              </div>
            </div>

            {/* Metric 2 */}
            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">রক্ত দিতে প্রস্তুত (সক্রিয়)</span>
                <span className="text-2xl font-black text-slate-800">{stats.availableDonors} জন</span>
              </div>
            </div>

            {/* Metric 3 */}
            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl">
                <UserPlus className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">আজকে রেজিস্ট্রেশন</span>
                <span className="text-2xl font-black text-slate-800">{stats.registeredToday} জন</span>
              </div>
            </div>

            {/* Metric 4 */}
            <div className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center gap-4 shadow-sm">
              <div className="p-3 bg-red-50 text-red-600 rounded-2xl">
                <Heart className="w-6 h-6 fill-current" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">অ্যাকাউন্ট ব্লকড</span>
                <span className="text-2xl font-black text-slate-800">{stats.blockedDonors} জন</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* 2. Blood Groups Distribution Progress Meters */}
      {!statsLoading && stats && (
        <div className="bg-white border border-slate-100 rounded-2xl p-6">
          <h3 className="font-bold text-slate-800 text-sm mb-4">রক্তের গ্রুপ ভিত্তিক পরিসংখ্যান বিশ্লেষণ</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4 text-center">
            {Object.entries(stats.groupCounts).map(([group, count]) => {
              const perc = stats.totalDonors > 0 ? (Number(count) / stats.totalDonors) * 100 : 0;
              return (
                <div key={group} className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl">
                  <div className="w-8 h-8 rounded-full bg-red-600 text-white font-bold flex items-center justify-center mx-auto mb-2 text-xs font-sans">
                    {group}
                  </div>
                  <div className="text-xl font-bold text-slate-800 font-mono">{count}</div>
                  <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-2">
                    <div className="bg-red-600 h-full" style={{ width: `${perc}%` }}></div>
                   </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Donor Addition & Bulk Data Entry Section */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm border-t-4 border-t-red-600 p-6 space-y-6">
        <div>
          <h3 className="font-bold text-slate-850 text-sm flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-red-600" />
            রক্তদাতা সংযোজন ও বাল্ক ডাটা এন্ট্রি (Add Donor & Bulk Data Entry)
          </h3>
          <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
            এখানে নতুন রক্তদাতার ডাটা এন্ট্রি করতে পারবেন। একের পর এক রক্তদাতার ডাটা টাইপ করে <b>"প্রস্তুত তালিকায় যোগ করুন"</b> বোতামে ক্লিক করে বাল্ক তালিকা প্রস্তুত করতে পারেন, অথবা সরাসরি <b>"সরাসরি সেভ করুন"</b> বোতাম চেপে একে একে সাথে সাথে সেভ করতে পারেন।
          </p>
        </div>

        <form onSubmit={handleAddToQueue} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          {/* Full Name */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">পূর্ণ নাম <span className="text-red-600 font-bold">*</span></label>
            <input
              type="text"
              value={bName}
              onChange={(e) => setBName(e.target.value)}
              placeholder="উদা: মো: রফিকুল ইসলাম"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-medium"
            />
          </div>

          {/* Blood Group */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">রক্তের গ্রুপ <span className="text-red-600 font-bold">*</span></label>
            <select
              value={bBloodGroup}
              onChange={(e) => setBBloodGroup(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-medium"
            >
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">মোবাইল নম্বর <span className="text-red-600 font-bold">*</span></label>
            <input
              type="text"
              value={bPhone}
              onChange={(e) => setBPhone(e.target.value)}
              placeholder="উদা: 01712345678"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-mono font-medium"
            />
          </div>

          {/* Union */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">ইউনিয়ন / পৌরসভা <span className="text-red-600 font-bold">*</span></label>
            <select
              value={bUnion}
              onChange={(e) => setBUnion(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-medium"
            >
              {unions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>

          {/* Ward */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">ওয়ার্ড নম্বর <span className="text-red-600 font-bold">*</span></label>
            <select
              value={bWard}
              onChange={(e) => setBWard(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-medium"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
                <option key={w} value={w.toString()}>{w} নম্বর ওয়ার্ড</option>
              ))}
            </select>
          </div>

          {/* Village */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">গ্রাম / মহল্লা <span className="text-red-600 font-bold">*</span></label>
            <input
              type="text"
              value={bVillage}
              onChange={(e) => setBVillage(e.target.value)}
              placeholder="উদা: কালিপুর গ্রাম"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800 font-medium"
            />
          </div>

          {/* Last Donation Date */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">সর্বশেষ রক্তদান (ঐচ্ছিক)</label>
            <input
              type="date"
              value={bLastDonation}
              onChange={(e) => setBLastDonation(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800"
            />
          </div>

          {/* Default Password */}
          <div>
            <label className="block text-slate-705 font-bold mb-1">লগইন পাসওয়ার্ড (ঐচ্ছিক)</label>
            <input
              type="text"
              value={bPassword}
              onChange={(e) => setBPassword(e.target.value)}
              placeholder="ডিফল্ট: 123456"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white text-slate-800"
            />
          </div>

          {/* Form Submit buttons */}
          <div className="sm:col-span-2 md:col-span-4 flex flex-wrap gap-3 pt-2 justify-end">
            <button
              type="button"
              onClick={handleSaveImmediately}
              disabled={bulkSubmitting}
              className="px-5 py-2.5 text-xs font-semibold text-slate-750 bg-slate-100 hover:bg-slate-200 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {bulkSubmitting ? (
                <span className="w-3.5 h-3.5 border-2 border-slate-500 border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <Save className="w-3.5 h-3.5 text-slate-500" />
              )}
              সরাসরি সেভ করুন (একক এন্ট্রি)
            </button>

            <button
              type="submit"
              disabled={bulkSubmitting}
              className="px-6 py-2.5 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              প্রস্তুত তালিকায় যোগ করুন (বাল্ক এন্ট্রি)
            </button>
          </div>
        </form>

        {/* Temporary enqueued bulk items table list */}
        {bulkQueue.length > 0 && (
          <div className="border border-red-100 bg-red-50/10 rounded-2xl p-4 md:p-5 space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-red-100/55 pb-3">
              <div>
                <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse block"></span>
                  আপলোডের জন্য প্রস্তুত রক্তদাতাদের তালিকা ({bulkQueue.length} জন)
                </h4>
                <p className="text-[10px] text-slate-500 mt-0.5">সবগুলো টাইপ শেষ হলে নিচে <b>"সকল প্রস্তুত ডাটা একসাথে সাবমিট করুন"</b> বোতামে ক্লিক করুন।</p>
              </div>
              <button
                type="button"
                onClick={() => setBulkQueue([])}
                className="text-[10px] text-red-600 hover:underline font-bold cursor-pointer"
              >
                প্রস্তুত তালিকা ক্লিয়ার করুন
              </button>
            </div>

            <div className="overflow-x-auto max-h-[250px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-[11px] bg-white rounded-xl border border-slate-200">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                    <th className="p-3">ক্রমিক</th>
                    <th className="p-3">পূর্ণ নাম</th>
                    <th className="p-3 text-center">গ্রুপ</th>
                    <th className="p-3">মোবাইল নম্বর</th>
                    <th className="p-3">ইউনিয়ন ও গ্রাম</th>
                    <th className="p-3">রক্তদান</th>
                    <th className="p-3 text-right">পদক্ষেপ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {bulkQueue.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-400">{idx + 1}</td>
                      <td className="p-3 font-bold">{item.fullName}</td>
                      <td className="p-3 text-center">
                        <span className="inline-block bg-red-50 text-red-750 font-black rounded px-2 py-0.5 text-[10px] border border-red-100">{item.bloodGroup}</span>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-850">{item.phoneNumber}</td>
                      <td className="p-3 text-slate-650">{item.union}, {item.ward} নং ওয়ার্ড, {item.village}</td>
                      <td className="p-3 text-slate-400">{item.lastDonationDate || "নজর নেই/কখনো নয়"}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveFromQueue(idx)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSubmitQueue}
                disabled={bulkSubmitting}
                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {bulkSubmitting ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <CheckCircle className="w-4 h-4 fill-current animate-pulse" />
                )}
                সকল প্রস্তুত ডাটা একসাথে সাবমিট করুন ({bulkQueue.length} জন)
              </button>
            </div>
          </div>
        )}

        {/* Bulk Submission Feedback report display */}
        {bulkFeedback && (
          <div className="border border-slate-200 rounded-2xl p-4 text-xs space-y-2 animate-in fade-in duration-200 bg-slate-50/50">
            <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-slate-600" />
              ভর্তি প্রক্রিয়াকরণ ফলাফল (Submission Feedback Report):
            </h4>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <div className="bg-emerald-50 border border-emerald-100 p-3.5 rounded-xl text-emerald-800">
                <p className="font-bold text-emerald-950 flex items-center gap-1 text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 block"></span>
                  সফলভাবে যুক্ত হয়েছে: {bulkFeedback.successCount} জন
                </p>
                <p className="mt-1 text-[10px] text-emerald-600/90 leading-normal">সবগুলো সঠিক নিবন্ধিত ডুপ্লিকেট-মুক্ত রক্তদাতা ডাটাবেজে সফলভাবে ইনজেক্ট সম্পন্ন হয়েছে।</p>
              </div>

              {bulkFeedback.errors.length > 0 ? (
                <div className="bg-red-50 border border-red-100 p-3.5 rounded-xl text-red-800">
                  <p className="font-bold text-red-950 flex items-center gap-1 text-xs">
                    <span className="w-2 h-2 rounded-full bg-red-600 block animate-ping"></span>
                    নিবন্ধন ব্যর্থ হয়েছে: {bulkFeedback.errors.length} টি ক্ষেত্রে
                  </p>
                  <div className="mt-1.5 max-h-[110px] overflow-y-auto space-y-1 text-[9px] font-mono list-disc pl-1 text-red-700 leading-relaxed">
                    {bulkFeedback.errors.map((err, idx) => (
                      <div key={idx}>• {err}</div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-slate-600 flex items-center text-xs">
                  কোনো প্রকার রেজিস্ট্রেশন ত্রূতি ঘটেনি। প্রস্তুতকৃত সব ডাটা নির্ভুলভাবে ডাটাবেজে সেভ করা হয়েছে।
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Donor Management list table */}
      <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-bold text-slate-800 text-sm">ডোনার ম্যানেজমেন্ট (রক্তদাতাদের তালিকা)</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">সব রক্তদাতাদের বিবরণ দেখুন, ব্লক করুন বা এডিট/ডিলিট করুন।</p>
          </div>
          <button 
            onClick={fetchAllAdminData}
            className="text-xs bg-slate-100 hover:bg-slate-200 font-semibold px-4 py-2 rounded-xl transition-colors shrink-0"
          >
            তালিক রিফ্রেশ করুন
          </button>
        </div>

        {donorsLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">ডাটাবেজ থেকে ডোনারদের বিবরণ লোড করা হচ্ছে...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-700 font-bold uppercase tracking-wider">
                  <th className="p-4 py-3">পূর্ণ নাম</th>
                  <th className="p-4 py-3">গ্রুপ</th>
                  <th className="p-4 py-3">মোবাইল নম্বর</th>
                  <th className="p-4 py-3">ইউনিয়ন ও গ্রাম</th>
                  <th className="p-4 py-3">রক্তদান</th>
                  <th className="p-4 py-3">স্থিতি</th>
                  <th className="p-4 py-3 text-right">পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-750">
                {donors.map((d) => (
                  <tr key={d.phoneNumber} className={`hover:bg-slate-50 ${d.isBlocked ? "bg-red-50/40" : ""}`}>
                    <td className="p-4 py-3.5 font-bold">
                      <div className="flex items-center gap-1 text-slate-800">
                        {d.fullName}
                        {d.isVerified && (
                          <BadgeCheck className="w-4 h-4 text-blue-600 fill-blue-600 !text-white" title="সত্যতা যাচাইকৃত" />
                        )}
                      </div>
                    </td>
                    <td className="p-4 py-3.5">
                      <span className="inline-block bg-red-50 text-red-700 font-bold rounded px-2 py-0.5 border border-red-100 font-sans">{d.bloodGroup}</span>
                    </td>
                    <td className="p-4 py-3.5 font-mono font-medium">{d.phoneNumber}</td>
                    <td className="p-4 py-3.5">
                      <div className="font-semibold">{d.union}</div>
                      <div className="text-[10px] text-slate-400">{d.ward} নং ওয়ার্ড, {d.village}</div>
                    </td>
                    <td className="p-4 py-3.5">{d.lastDonationDate || "কখনো নয়"}</td>
                    <td className="p-4 py-3.5">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        d.isBlocked
                          ? "bg-red-100 text-red-700"
                          : d.available
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-650"
                      }`}>
                        {d.isBlocked ? "ব্লকড" : d.available ? "সক্রিয় প্রস্তুত" : "প্রস্তুত নন"}
                      </span>
                    </td>
                    <td className="p-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleVerifyDonor(d.phoneNumber, !d.isVerified)}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-lg border cursor-pointer transition-colors ${
                          d.isVerified
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-slate-100 text-slate-650 border-slate-200 hover:border-blue-400"
                        }`}
                      >
                        <BadgeCheck className={`w-3.5 h-3.5 ${d.isVerified ? "text-blue-600 fill-blue-600 !text-white" : ""}`} />
                        {d.isVerified ? "ভেরিফাইড" : "যাচাই করুন"}
                      </button>
                      <button
                        onClick={() => handleToggleBlockDonor(d.phoneNumber, !d.isBlocked)}
                        className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-1 rounded-lg border cursor-pointer ${
                          d.isBlocked
                            ? "bg-emerald-50 text-emerald-700 border-emerald-100"
                            : "bg-amber-50 text-amber-700 border-amber-100"
                        }`}
                      >
                        {d.isBlocked ? "আন-ব্লক" : "ব্লক"}
                      </button>
                      <button
                        onClick={() => { setEditingDonor(d); setOriginalPhone(d.phoneNumber); }}
                        className="p-1.5 text-slate-600 hover:text-red-600 rounded-lg hover:bg-slate-100 cursor-pointer inline-flex"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteDonor(d.phoneNumber)}
                        className="p-1.5 text-red-600 hover:text-white rounded-lg hover:bg-red-600 cursor-pointer inline-flex"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- DONATION LOGS AND RECORDS SECTION --- */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm border-t-4 border-t-emerald-600 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-bold text-slate-850 text-sm flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-emerald-600" />
              রক্তدان ইতিহাস ও লগ সিস্টেম (Donation Logs & Record System)
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">
              যখনই কোনো রক্তদাতা রক্তদান করবেন, এখানে তার বিবরণ রেকর্ড করে রাখতে পারবেন। এটি করার সাথে সাথে ওই রক্তদাতার প্রোফাইলে <b>"সর্বশেষ রক্তদানের তারিখ"</b> অটোমেটিক রিয়েল-টাইমে আপডেট হয়ে যাবে এবং ৩ মাসের জন্য তার অ্যাভেইলেবিলিটি নিরাপদ থাকবে।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Log Form */}
          <form onSubmit={handleAddDonationLog} className="lg:col-span-12 xl:col-span-5 bg-slate-50/50 border border-slate-100 p-5 rounded-2xl space-y-4 text-xs">
            <h4 className="font-bold text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-1">
              <Plus className="w-4 h-4 text-emerald-600" />
              রক্তদান বিবরণ লগার (Add New Donation Log)
            </h4>

            {/* Select Donor */}
            <div>
              <label className="block text-slate-700 font-bold mb-1 col-span-2">
                রক্তদাতা সিলেক্ট করুন <span className="text-red-500 font-bold">*</span>
              </label>
              <select
                value={selectedDonorPhone}
                onChange={(e) => setSelectedDonorPhone(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              >
                <option value="">-- রক্তদাতা নির্বাচন করুন --</option>
                {donors.map((d) => (
                  <option key={d.phoneNumber} value={d.phoneNumber}>
                    {d.fullName} ({d.bloodGroup}) [নম্বর: {d.phoneNumber}] - {d.union}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Donation Date */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  রক্তদানের তারিখ <span className="text-red-500 font-bold">*</span>
                </label>
                <input
                  type="date"
                  value={logDate}
                  onChange={(e) => setLogDate(e.target.value)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              {/* Bags Donated */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">ব্যাগ সংখ্যা</label>
                <select
                  value={logBags}
                  onChange={(e) => setLogBags(Number(e.target.value))}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                >
                  {[1, 2, 3, 4, 5].map((b) => (
                    <option key={b} value={b}>{b} ব্যাগ</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Patient Name */}
            <div>
              <label className="block text-slate-700 font-bold mb-1">রোগীর নাম / প্রয়োজন (ঐচ্ছিক)</label>
              <input
                type="text"
                value={logPatient}
                onChange={(e) => setLogPatient(e.target.value)}
                placeholder="উদা: মোতালেব মিয়া (হার্ট অপারেশন)"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Donation Location */}
            <div>
              <label className="block text-slate-700 font-bold mb-1">রক্তদানের স্থান / হাসপাতাল (ঐচ্ছিক)</label>
              <input
                type="text"
                value={logLocation}
                onChange={(e) => setLogLocation(e.target.value)}
                placeholder="উদা: হোমনা উপজেলা স্বাস্থ্য কমপ্লেক্স"
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Details */}
            <div>
              <label className="block text-slate-700 font-bold mb-1">অতিরিক্ত বিবরণ (ঐচ্ছিক)</label>
              <textarea
                value={logDetails}
                onChange={(e) => setLogDetails(e.target.value)}
                placeholder="রক্তদান সংক্রান্ত অন্য কোনো তথ্য থাকলে লিখতে পারেন..."
                rows={2}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={logSubmitting}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {logSubmitting ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  নতুন লগ রেকর্ড যুক্ত করুন
                </>
              )}
            </button>
          </form>

          {/* Records List Table */}
          <div className="lg:col-span-12 xl:col-span-7 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2 items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5 self-start sm:self-center">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                মোট রক্তদান লগের রেকর্ড তালিকা ({logs.length} টি)
              </h4>
              <input
                type="text"
                value={logSearchQuery}
                onChange={(e) => setLogSearchQuery(e.target.value)}
                placeholder="খুঁজুন (নাম, মোবাইল নম্বর, বা হাসপাতালের নাম)..."
                className="w-full sm:w-64 text-[11px] px-3 py-2 border border-slate-200 rounded-xl bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500 shadow-3xs"
              />
            </div>

            {logsLoading ? (
              <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl">লগলোড করা হচ্ছে...</div>
            ) : logs.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-450 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                এখনো কোনো রক্তদানের লগ ডাটাবেজে যুক্ত করা হয়নি।
              </div>
            ) : (
              <div className="border border-slate-100 rounded-2xl overflow-hidden shadow-3xs max-h-[460px] overflow-y-auto">
                <table className="w-full border-collapse text-[11px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 text-slate-605 font-bold">
                      <th className="p-3 text-left">রক্তদাতা ও গ্রুপ</th>
                      <th className="p-3 text-left">তারিখ ও ব্যাগ</th>
                      <th className="p-3 text-left">রোগী ও স্থান</th>
                      <th className="p-3 text-right">পদক্ষেপ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                    {logs
                      .filter((l) => {
                        const q = logSearchQuery.toLowerCase();
                        return (
                          l.donorName?.toLowerCase().includes(q) ||
                          l.donorPhone?.toLowerCase().includes(q) ||
                          l.patientName?.toLowerCase().includes(q) ||
                          l.location?.toLowerCase().includes(q)
                        );
                      })
                      .map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/50">
                          <td className="p-3">
                            <div className="font-bold text-slate-800">{log.donorName}</div>
                            <div className="text-[9px] text-slate-500 font-semibold">{log.donorPhone}</div>
                            <span className="inline-block mt-0.5 bg-red-50 text-red-600 font-black rounded px-1.5 py-0.5 text-[9px] border border-red-100 font-sans">
                              {log.bloodGroup}
                            </span>
                          </td>
                          <td className="p-3 font-medium">
                            <div className="font-bold text-slate-700 font-sans">{log.donationDate}</div>
                            <div className="text-[10px] text-slate-500 font-bold">{log.bagsCount} ব্যাগ দেওয়া হয়েছে</div>
                          </td>
                          <td className="p-3">
                            {log.patientName && (
                              <div className="font-semibold text-slate-800">রোগী: {log.patientName}</div>
                            )}
                            {log.location && (
                              <div className="text-[9px] text-slate-500 leading-normal font-medium max-w-[150px] truncate" title={log.location}>
                                স্থান: {log.location}
                              </div>
                            )}
                            {log.details && (
                              <div className="text-[9px] text-slate-400 max-w-[150px] truncate" title={log.details}>
                                {log.details}
                              </div>
                            )}
                          </td>
                          <td className="p-3 text-right">
                            <button
                              onClick={() => handleDeleteLog(log.id)}
                              className="p-1.5 text-red-550 hover:bg-red-50 hover:text-red-700 rounded-lg transition-colors cursor-pointer"
                              title="লগ চিরতরে মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dynamic 3.5: Password Reset Requests via Chat module */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm border-t-4 border-t-amber-500 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500 animate-pulse animate-duration-1000" />
              পাসওয়ার্ড রিসেট অনুরোধসমূহ (Chat Reset Requests)
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">
              ব্যবহারকারীরা তাদের পাসওয়ার্ড ভুলে গেলে যখন চ্যাটবটের মাধ্যমে অনুরোধ করেন, তা এই অ্যাডমিন কন্ট্রোল ডেকে জমা হয়। ভেরিফাই করে পাসওয়ার্ড ডিফল্ট (123456) করে দিতে পারেন।
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {passwordResets.filter(r => r.status === "pending").length > 0 && (
              <span className="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full text-[10px] animate-pulse">
                {passwordResets.filter(r => r.status === "pending").length} টি নতুন অপেক্ষা করছে
              </span>
            )}
            <button
              onClick={fetchPasswordResets}
              disabled={passwordResetsLoading}
              className="text-xs font-semibold bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              রিসেট লিস্ট রিফ্রেশ
            </button>
          </div>
        </div>

        {passwordResetsLoading ? (
          <div className="text-center py-6 text-xs text-slate-500 animate-pulse">অনুরোধের তালিকা খোঁজা হচ্ছে...</div>
        ) : passwordResets.length === 0 ? (
          <div className="text-center py-8 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <p className="text-xs text-slate-500 font-medium">বর্তমানে কোনো পাসওয়ার্ড রিসেটের ঝুলন্ত অনুরোধ নেই। 😊</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs bg-white rounded-xl border border-slate-200">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 text-slate-600 font-bold">
                  <th className="p-3">মোবাইল নম্বর</th>
                  <th className="p-3">রক্তদাতার নাম</th>
                  <th className="p-3 text-center">গ্রুপ</th>
                  <th className="p-3">অনুরোধের তারিখ ও সময়</th>
                  <th className="p-3">স্থিতি</th>
                  <th className="p-3 text-right">পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {passwordResets.map((r) => (
                  <tr key={r.id || r.phoneNumber} className={`hover:bg-slate-50/50 ${r.status === "pending" ? "bg-amber-50/15" : ""}`}>
                    <td className="p-3 font-mono font-bold text-slate-800 text-sm">
                      {r.phoneNumber}
                    </td>
                    <td className="p-3 font-bold text-slate-800">
                      {r.fullName || "অজানা রক্তদাতা"}
                    </td>
                    <td className="p-3 text-center">
                      <span className="inline-block bg-red-50 text-red-650 font-black rounded px-2.5 py-0.5 text-[10px] border border-red-150">
                        {r.bloodGroup || "O+"}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 font-mono text-[11px]">
                      {r.createdAt ? new Date(r.createdAt).toLocaleString("bn-BD") : "নির্ধারিত নয়"}
                    </td>
                    <td className="p-3">
                      {r.status === "pending" ? (
                        <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded-full text-[10px] border border-amber-100">
                          🕒 অপেক্ষমান
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-750 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-100">
                          ✅ সম্পন্ন
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex gap-2 justify-end items-center">
                        {r.status === "pending" && (
                          <button
                            onClick={() => handleResetPassword(r.phoneNumber)}
                            disabled={resetsUpdating === r.phoneNumber}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] px-3 py-1.5 rounded-lg transition-all shadow-xs cursor-pointer flex items-center gap-1 disabled:opacity-50"
                          >
                            🔑 রিসেট (123456)
                          </button>
                        )}
                        <button
                          onClick={() => handleDeletePasswordReset(r.phoneNumber)}
                          disabled={resetsUpdating === r.phoneNumber}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                          title="অনুরোধটি মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Location Settings & SEO configuration panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Homna Area Management */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-800 text-sm mb-1.5 flex items-center gap-1.5">
              <Globe className="w-5 h-5 text-red-600" />
              হোমনা এলাকা ম্যানেজমেন্ট
            </h3>
            <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
              আপনার ব্লাড ব্যাংকে অনুসন্ধানের জন্য ইউনিয়নে ও পৌরসভা সংযোজন করুন।
            </p>

            <div className="space-y-2 max-h-[220px] overflow-y-auto mb-4 border border-slate-100 p-2.5 rounded-xl bg-slate-50">
              {unions.map((u) => (
                <div key={u} className="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg shadow-2xs border border-slate-100 text-xs">
                  <span className="font-medium text-slate-800">{u}</span>
                  <button
                    onClick={() => handleRemoveUnion(u)}
                    className="text-red-500 hover:text-red-700 p-1 rounded hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={newUnion}
              onChange={(e) => setNewUnion(e.target.value)}
              placeholder="নতুন ইউনিয়নের নাম লিখুন"
              className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
            <button
              onClick={handleAddUnion}
              className="bg-red-600 hover:bg-red-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              যুক্ত করুন
            </button>
          </div>
        </div>

        {/* SEO Metadata and Verification settings */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h3 className="font-bold text-slate-800 text-sm mb-1.5 flex items-center gap-1.5">
            <Sliders className="w-5 h-5 text-red-600" />
            SEO এবং সার্চ কনসোল সেটিং
          </h3>
          <p className="text-[10px] text-slate-400 mb-4 leading-relaxed">
            গুগল রোবট যাতে সহজে আপনার পেইজ ইনডেক্স করতে পারে তার জন্য মেটা ট্যাগ বসান।
          </p>

          {settingsLoading ? (
            <div className="animate-pulse space-y-3">
              <div className="h-10 bg-slate-100 rounded-xl" />
              <div className="h-16 bg-slate-100 rounded-xl" />
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">HTML Title (এসইও টাইটেল)</label>
                <input
                  type="text"
                  value={settings.metaTitle}
                  onChange={(e) => setSettings({ ...settings, metaTitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Meta Description (এসইও বর্ণনা)</label>
                <textarea
                  value={settings.metaDescription}
                  onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">গুগল সাইট ভেরিফিকেশন কোড</label>
                  <input
                    type="text"
                    value={settings.googleVerificationCode || ""}
                    onChange={(e) => setSettings({ ...settings, googleVerificationCode: e.target.value })}
                    placeholder="উদা: google842dfjhsk4"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">গুগল অ্যানালিটিক্স ট্যাগ কোড ID</label>
                  <input
                    type="text"
                    value={settings.analyticsCode || ""}
                    onChange={(e) => setSettings({ ...settings, analyticsCode: e.target.value })}
                    placeholder="উদা: G-XXXXXXXXXX"
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white font-mono"
                  />
                </div>
              </div>

              <button
                onClick={() => handleSaveSettings(settings)}
                disabled={settingsSaving}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow cursor-pointer"
              >
                {settingsSaving ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    সেটিংস পরিবর্তন সংরক্ষণ করুন
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editing Donor Popup Modal */}
      {editingDonor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden border border-slate-100 p-6 animate-in fade-in zoom-in-95 duration-200 text-xs">
            <h3 className="font-bold text-slate-800 text-sm mb-4 flex items-center gap-1">
              <Edit2 className="w-4 h-4 text-red-600" />
              রক্তদাতার বিবরণ এডিট করুন
            </h3>

            <form onSubmit={handleSaveEditDonor} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">পূর্ণ নাম</label>
                  <input
                    type="text"
                    value={editingDonor.fullName}
                    onChange={(e) => setEditingDonor({ ...editingDonor, fullName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">মোবাইল নম্বর <span className="text-red-600 font-bold">*</span></label>
                  <input
                    type="text"
                    value={editingDonor.phoneNumber}
                    onChange={(e) => setEditingDonor({ ...editingDonor, phoneNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">রক্তের গ্রুপ</label>
                  <select
                    value={editingDonor.bloodGroup}
                    onChange={(e) => setEditingDonor({ ...editingDonor, bloodGroup: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1"> ইউনিয়ন / পৌরসভা</label>
                  <select
                    value={editingDonor.union}
                    onChange={(e) => setEditingDonor({ ...editingDonor, union: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    {unions.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">ওয়ার্ড নম্বর</label>
                  <select
                    value={editingDonor.ward}
                    onChange={(e) => setEditingDonor({ ...editingDonor, ward: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(w => (
                      <option key={w} value={w.toString()}>{w} নম্বর ওয়ার্ড</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">গ্রাম / মহল্লা</label>
                  <input
                    type="text"
                    value={editingDonor.village}
                    onChange={(e) => setEditingDonor({ ...editingDonor, village: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">সর্বশেষ রক্তদানের তারিখ</label>
                  <input
                    type="date"
                    value={editingDonor.lastDonationDate || ""}
                    onChange={(e) => setEditingDonor({ ...editingDonor, lastDonationDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">রোল (অ্যাডমিন স্তর)</label>
                  <select
                    value={editingDonor.role}
                    onChange={(e) => setEditingDonor({ ...editingDonor, role: e.target.value as any })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  >
                    <option value="donor">রক্তদাতা (Donor)</option>
                    <option value="admin">সুপার অ্যাডমিন (Admin)</option>
                  </select>
                </div>

                <div className="col-span-2 grid grid-cols-2 gap-3 pt-2">
                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-100 p-2.5 rounded-xl">
                    <input
                      type="checkbox"
                      id="edit-availability"
                      checked={editingDonor.available}
                      onChange={(e) => setEditingDonor({ ...editingDonor, available: e.target.checked })}
                      className="w-4 h-4 rounded text-red-600 focus:ring-red-500 cursor-pointer"
                    />
                    <label htmlFor="edit-availability" className="font-semibold text-slate-700 cursor-pointer text-xs">রক্ত দিতে প্রস্তুত (Available)</label>
                  </div>
                  <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 p-2.5 rounded-xl">
                    <input
                      type="checkbox"
                      id="edit-verified"
                      checked={editingDonor.isVerified || false}
                      onChange={(e) => setEditingDonor({ ...editingDonor, isVerified: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <label htmlFor="edit-verified" className="font-semibold text-blue-900 cursor-pointer text-xs">সত্যতা যাচাইকৃত (Verified)</label>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingDonor(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  বাতিল করুন
                </button>
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2 rounded-xl transition-colors flex items-center justify-center gap-1 shadow cursor-pointer"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  সংরক্ষণ করুন
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Framer Motion Confirmation Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden border border-slate-100 p-6 text-xs"
            >
              <div className="flex items-start gap-4 mb-4">
                <div className="p-2.5 bg-red-50 text-red-600 rounded-xl shrink-0">
                  <AlertTriangle className="w-5 h-5 animate-bounce-slow" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">
                    {confirmModal.title}
                  </h3>
                  <p className="text-slate-500 mt-1 leading-relaxed">
                    {confirmModal.description}
                  </p>
                </div>
              </div>

              <div className="flex gap-2.5 justify-end pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  {confirmModal.cancelText || "না, বাতিল করুন"}
                </button>
                <button
                  type="button"
                  onClick={confirmModal.onConfirm}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold px-5 py-2 rounded-xl transition-colors shadow cursor-pointer font-medium"
                >
                  {confirmModal.confirmText || "হ্যাঁ, মুছে ফেলুন"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
