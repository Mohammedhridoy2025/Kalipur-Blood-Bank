import React, { useState } from "react";
import { UserPlus, Check, Lock, Phone, User, Calendar, MapPin, Eye, EyeOff } from "lucide-react";
import { Donor } from "../types";

interface RegistrationFormProps {
  unions: string[];
  onSuccess: (donor: Donor) => void;
  onToggleLogin: () => void;
}

export default function RegistrationForm({ unions, onSuccess, onToggleLogin }: RegistrationFormProps) {
  const [fullName, setFullName] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [union, setUnion] = useState("");
  const [ward, setWard] = useState("");
  const [village, setVillage] = useState("");
  const [lastDonationDate, setLastDonationDate] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const wards = Array.from({ length: 9 }, (_, i) => (i + 1).toString());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    // Simple validations
    if (!fullName.trim()) return setErrorMsg("অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন।");
    if (!bloodGroup) return setErrorMsg("একটি রক্তের গ্রুপ নির্বাচন করুন।");
    
    // Bangladeshi Phone Validation
    const rawPhone = phoneNumber.trim().replace(/\s+/g, "");
    if (!/^01[3-9]\d{8}$/.test(rawPhone)) {
      return setErrorMsg("অনুগ্রহ করে সঠিক ১১-ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।");
    }

    if (!union) return setErrorMsg("আপনার ইউনিয়ন বা পৌরসভা সিলেক্ট করুন।");
    if (!ward) return setErrorMsg("ওয়ার্ড নম্বর সিলেক্ট করুন।");
    if (!village.trim()) return setErrorMsg("আপনার গ্রাম অথবা মহল্লার নাম লিখুন।");
    if (password.length < 6) return setErrorMsg("অ্যাকাউন্ট সুরক্ষার জন্য পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হওয়া আবশ্যক।");

    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          bloodGroup,
          phoneNumber: rawPhone,
          union,
          ward,
          village: village.trim(),
          lastDonationDate,
          password
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        onSuccess(data.user);
      } else {
        setErrorMsg(data.error || "নিবন্ধন সম্পন্ন করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।");
      }
    } catch (err) {
      setErrorMsg("সার্ভারের সাথে সংযোগ স্থাপন করা সম্ভব হয়নি। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 max-w-2xl mx-auto p-6 md:p-8 relative overflow-hidden transition-all duration-305" id="register-form-section">
      {/* Decorative top accent gradient bar */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />
      <div className="text-center mb-6 relative z-10">
        <div className="w-12 h-12 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center mx-auto mb-3 border border-red-100 dark:border-red-900/40 shadow-xs">
          <UserPlus className="w-6 h-6 text-red-600 dark:text-red-400 animate-pulse" />
        </div>
        <h2 className="text-xl font-bold text-slate-800 dark:text-white">রক্তদাতা হিসেবে নিবন্ধন করুন</h2>
        <p className="text-xs text-slate-400 mt-1">
          জরুরি সংকটের সময় রক্তদান করে মানুষের পাশে দাঁড়ান। আজই কালিপুর ব্লাড ব্যাংকে যুক্ত হোন।
        </p>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-600 text-xs py-3 px-4 rounded-xl mb-6">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          
          {/* Full Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-400" />
              পূর্ণ নাম <span className="text-red-505 font-bold text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="উদা: রফিকুল ইসলাম"
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
          </div>

          {/* Blood Group */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              রক্তের গ্রুপ <span className="text-red-600 font-bold">*</span>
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

          {/* Mobile Phone Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              মোবাইল নম্বর <span className="text-red-600 font-bold">*</span>
            </label>
            <input
              type="tel"
              required
              maxLength={11}
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="উদা: 01712345678"
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white font-mono"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-slate-400" />
              অ্যাকাউন্টের পাসওয়ার্ড <span className="text-red-600 font-bold">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড"
                className="w-full text-slate-800 text-sm pl-3.5 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="md:col-span-2 border-t border-slate-150 pt-4 mt-1">
            <h3 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-1">
              <MapPin className="w-4 h-4 text-red-500" />
              ঠিকানা (হোমনা উপজেলা কেন্দ্রিক ফিল্ডসমূহ)
            </h3>
          </div>

          {/* Union */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ইউনিয়ন / পৌরসভা <span className="text-red-600 font-bold">*</span>
            </label>
            <select
              required
              value={union}
              onChange={(e) => setUnion(e.target.value)}
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            >
              <option value="">সিলেক্ট করুন</option>
              {unions.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>

          {/* Ward Number */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              ওয়ার্ড নম্বর <span className="text-red-500 font-bold">*</span>
            </label>
            <select
              required
              value={ward}
              onChange={(e) => setWard(e.target.value)}
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            >
              <option value="">সিলেক্ট করুন</option>
              {wards.map((w) => (
                <option key={w} value={w}>{w} নম্বর ওয়ার্ড</option>
              ))}
            </select>
          </div>

          {/* Village / Para */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              গ্রাম / মহল্লা <span className="text-red-500 font-bold">*</span>
            </label>
            <input
              type="text"
              required
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              placeholder="উদা: কালিপুর পূর্বপাড়া বা উপজেলা কলোনি"
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
          </div>

          <div className="md:col-span-2 border-t border-slate-100 pt-4 mt-1">
            <h3 className="font-bold text-slate-700 text-sm mb-3 flex items-center gap-1">
              <Calendar className="w-4 h-4 text-emerald-500" />
              রক্তদানের তথ্য এবং স্থিতি
            </h3>
          </div>

          {/* Last Donation Date */}
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              সর্বশেষ রক্তদানের তারিখ (ঐচ্ছিক - আগে রক্তদান করে থাকলে দিন)
            </label>
            <input
              type="date"
              value={lastDonationDate}
              onChange={(e) => setLastDonationDate(e.target.value)}
              className="w-full text-slate-800 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
            <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
              * যদি আপনি সর্বশেষ দানের তারিখ সিলেক্ট করেন, আমাদের এআই সিস্টেম ৩ মাস বা ৯০ দিন পর আপনার প্রোফাইল স্ট্যাটাস সংক্রিয়ভাবে ওয়ান-ক্লিকে "রক্ত দিতে প্রস্তুত (Available)" মোডে রূপান্তর করে দিবে।
            </p>
          </div>

        </div>

        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 flex items-start gap-2.5 mt-2">
          <input
            type="checkbox"
            id="initial-available"
            defaultChecked
            disabled
            className="mt-1 w-4 h-4 accent-red-600 rounded"
          />
          <label htmlFor="initial-available" className="text-xs text-slate-600 leading-relaxed font-semibold">
            আইডি চালুর পর আমি রক্ত দেওয়ার জন্য প্রস্তুত আছি।
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-700 hover:to-amber-600 text-white font-bold py-3 px-6 rounded-xl shadow-md hover:shadow-red-500/20 transition-all duration-300 hover:scale-[1.01] flex items-center justify-center gap-2 text-sm cursor-pointer"
        >
          {loading ? (
            <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          ) : (
            <>
              <Check className="w-4 h-4" />
              নিবন্ধন সম্পন্ন করুন (Sign Up)
            </>
          )}
        </button>

        <p className="text-center text-xs text-slate-500 pt-2">
          ইতোমধ্যে অ্যাকাউন্ট আছে?{" "}
          <button
            type="button"
            onClick={onToggleLogin}
            className="text-red-600 font-bold hover:underline cursor-pointer"
          >
            এখানে লগইন করুন
          </button>
        </p>
      </form>
    </div>
  );
}
