import React, { useState, useEffect } from "react";
import { List, Plus, AlertCircle, Calendar, Hospital, Phone, ShieldAlert, CheckCircle, Trash2, MapPin, X } from "lucide-react";
import { EmergencyRequest, Donor } from "../types";

interface EmergencyNoticesProps {
  isAdmin: boolean;
  session?: Donor | null;
}

export default function EmergencyNotices({ isAdmin, session }: EmergencyNoticesProps) {
  const [requests, setRequests] = useState<EmergencyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form Fields
  const [patientName, setPatientName] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [hospital, setHospital] = useState("");
  const [location, setLocation] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [neededDate, setNeededDate] = useState("");
  const [details, setDetails] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");

  // Custom delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  // Fetch Requests
  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/emergency-requests");
      if (res.ok) {
        const data = await res.json();
        setRequests(data);
      }
    } catch (err) {
      console.error("Error fetching requests:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!patientName.trim() || !bloodGroup || !hospital.trim() || !phoneNumber.trim() || !neededDate) {
      return setFormError("সবগুলো আবশ্যকীয় তথ্য পূরণ করুন।");
    }

    setFormLoading(true);

    try {
      const res = await fetch("/api/emergency-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          bloodGroup,
          hospital,
          location,
          phoneNumber,
          neededDate,
          details,
          creatorPhone: session?.phoneNumber || ""
        })
      });

      if (res.ok) {
        setPatientName("");
        setBloodGroup("");
        setHospital("");
        setLocation("");
        setPhoneNumber("");
        setNeededDate("");
        setDetails("");
        setShowForm(false);
        fetchRequests();
      } else {
        const data = await res.json();
        setFormError(data.error || "জরুরি রিকোয়েস্ট পোস্ট করা সম্ভব হয়নি।");
      }
    } catch (err) {
      setFormError("সার্ভারের সাথে সংযোগে ত্রুটি ঘটেছে।");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteRequest = async (id: string) => {
    setDeleteError("");
    setDeleteLoading(true);

    try {
      const res = await fetch(`/api/emergency-requests/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        setRequests(requests.filter(r => r.id !== id));
        setDeleteTarget(null);
      } else {
        const data = await res.json();
        setDeleteError(data.error || "রিকোয়েস্টটি মুছতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      setDeleteError("সার্ভারের সাথে সংযোগে ত্রুটি ঘটেছে।");
      console.error("Error deleting request:", err);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="emergency-requests-section">
      {/* Header Board Controls */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 rounded-2xl p-6 text-white shadow-lg hover:shadow-red-500/10 flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden transition-all duration-300">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/5 rounded-full blur-xl pointer-events-none" />
        <div className="relative z-10">
          <h2 className="text-xl md:text-2xl font-bold flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 animate-pulse" />
            জরুরি রক্তের রিকোয়েস্ট পোস্ট
          </h2>
          <p className="text-xs text-red-50 mt-1 max-w-xl leading-relaxed">
            কোনো রোগীর জন্য জরুরি ভিত্তিতে রক্তের প্রয়োজন হলে এখানে পোস্ট করুন। আমাদের রক্তদাতাগণ অবিলম্বে যোগাযোগ করার চেষ্টা করবেন।
          </p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-white/95 hover:bg-white text-slate-900 font-extrabold px-5 py-2.5 rounded-xl text-xs transition-transform hover:scale-105 active:scale-95 shadow-md flex items-center gap-1.5 cursor-pointer relative z-10"
        >
          {showForm ? "রিকোয়েস্ট তালিকা দেখুন" : "নতুন রিকোয়েস্ট যুক্ত করুন"}
          {!showForm && <Plus className="w-4 h-4" />}
        </button>
      </div>

      {/* Write form */}
      {showForm && (
        <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-8 animate-in fade-in duration-200">
          <h3 className="font-bold text-slate-800 dark:text-white text-base mb-4 flex items-center gap-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Plus className="w-5 h-5 text-red-600" />
            জরুরি রক্তের পোস্ট ফর্ম
          </h3>

          {formError && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-xs py-2.5 px-4 rounded-xl mb-4">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateRequest} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Patient Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                রোগীর নাম বা বিবরণ <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="উদা: আব্দুল জলিল (ব্রেন অপারেশন)"
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              />
            </div>

            {/* Blood group */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                প্রয়োজনীয় রক্তের গ্রুপ <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="">সিলেক্ট করুন</option>
                {bloodGroups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Hospital */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                হাসপাতাল / মেডিকেল কলেজ <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                placeholder="উদা: হোমনা উপজেলা স্বাস্থ্য কমপ্লেক্স"
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              />
            </div>

            {/* Hospital location */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                যোগাযোগের স্থান / ঠিকানা
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="উদা: উপজেলা সদর রোড, হোমনা"
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              />
            </div>

            {/* Delivery Date/Time */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                কবে বা কখন রক্ত লাগবে? <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={neededDate}
                onChange={(e) => setNeededDate(e.target.value)}
                placeholder="উদা: আগামীকাল সকাল ১০টার মধ্যে"
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              />
            </div>

            {/* Contact person phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                যোগাযোগের মোবাইল নম্বর <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                required
                maxLength={11}
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="উদা: 018XXXXXXXX"
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white font-mono"
              />
            </div>

            {/* Details */}
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                রোগীর অতিরিক্ত বিবরণ বা চাহিদা (অন্য কোনো নির্দেশনা)
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="উদা: ২ ব্যাগ ও-পজিটিভ রক্ত লাগবে। ডোনারের যাতায়াত খরচ দেওয়া হবে।"
                rows={3}
                className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white resize-none"
              />
            </div>

            <div className="md:col-span-2 flex justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-5 py-2.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                বাতিল করুন
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-6 py-2.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {formLoading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                     রিকোয়েস্ট পাবলিশ করুন
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Notices Feed */}
      <div>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-500">জরুরি নোটিশ লোড হচ্ছে...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm flex flex-col items-center justify-center py-16">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-xl flex items-center justify-center mb-3">
              <AlertCircle className="w-6 h-6 animate-pulse" />
            </div>
            <h3 className="font-bold text-slate-700 text-sm">এই মুহূর্তে কোনো জরুরি রক্তের রিকোয়েস্ট নেই</h3>
            <p className="text-slate-400 text-xs mt-1 max-w-sm leading-relaxed">
              সারা উপজেলায় বর্তমানে সকল রোগীরা নিরাপদ আছেন। যদি কোনো রক্তের রিকোয়েস্ট থাকে, তবে উপরের বাটনে ক্লিক করে নোটিশ পোস্ট করতে পারেন।
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-l-4 border-l-red-650 border border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800 rounded-2xl p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 md:flex items-start justify-between gap-4"
              >
                <div className="space-y-3 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 text-white px-3.5 py-1 rounded-full font-black text-[11px] tracking-wide flex items-center justify-center shadow-xs">
                      {req.bloodGroup} রক্তের গ্রুপ প্রয়োজন
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      পোস্টের তারিখ: {new Date(req.createdAt).toLocaleDateString("bn-BD")}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-800 text-sm md:text-base">
                      রোগী: {req.patientName}
                    </h4>
                    {req.details && (
                      <p className="text-slate-600 text-xs mt-1.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed font-normal whitespace-pre-line">
                        {req.details}
                      </p>
                    )}
                  </div>

                  {/* Core parameters list */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Hospital className="w-4 h-4 text-slate-400 shrink-0" />
                      হাসপাতাল: <b className="text-slate-800 font-semibold">{req.hospital}</b>
                    </span>
                    {req.location && (
                      <span className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        ঠিকানা: <b className="text-slate-800 font-semibold">{req.location}</b>
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-slate-500">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      কখন লাগবে: <b className="text-red-600 font-bold">{req.neededDate}</b>
                    </span>
                  </div>
                </div>

                {/* Right controls - Contact or Admin delete */}
                <div className="mt-4 md:mt-0 flex flex-row md:flex-col justify-end gap-2 text-right shrink-0">
                  <a
                    href={`tel:${req.phoneNumber}`}
                    className="flex-1 md:flex-none inline-flex items-center justify-center gap-1 bg-red-600 hover:bg-red-700 text-white font-bold p-2.5 px-4 rounded-xl text-xs shadow-sm shadow-red-100 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 fill-current" />
                    যোগাযোগ করুন ({req.phoneNumber})
                  </a>
                  {(isAdmin || (session && (session.phoneNumber === req.phoneNumber || session.phoneNumber === req.creatorPhone))) && (
                    <button
                      onClick={() => req.id && setDeleteTarget(req.id)}
                      className="inline-flex items-center justify-center gap-1 text-red-600 bg-red-50 hover:bg-red-600 hover:text-white p-2 px-3 rounded-xl text-xs transition-colors border border-red-100 hover:border-transparent cursor-pointer hover:scale-[1.02]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      মুছে দিন
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity" onClick={() => setDeleteTarget(null)} />
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl relative z-10 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setDeleteTarget(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2.5 mb-4 text-red-600 dark:text-red-400">
              <div className="w-9 h-9 bg-red-50 dark:bg-red-950/30 rounded-xl flex items-center justify-center shadow-xs">
                <Trash2 className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-extrabold text-sm md:text-base text-slate-900 dark:text-white">
                রিকোয়েস্টটি মুছে ফেলবেন?
              </h3>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              আপনি কি নিশ্চিতভাবে এই জরুরি রক্তের রিকোয়েস্টটি ডিলিট করতে চান? এটি ডিলিট করার পর আর পুনরুদ্ধার করা যাবে না।
            </p>

            {deleteError && (
              <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 text-[11px] py-2 px-3 rounded-xl mb-4">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2.5 font-semibold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700/80 rounded-xl transition-all cursor-pointer"
              >
                না, ফিরিয়ে যান
              </button>
              <button
                type="button"
                onClick={() => handleDeleteRequest(deleteTarget)}
                disabled={deleteLoading}
                className="px-5 py-2.5 font-bold text-white bg-red-650 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                {deleteLoading ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    হ্যাঁ, মুছে ফেলুন
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
