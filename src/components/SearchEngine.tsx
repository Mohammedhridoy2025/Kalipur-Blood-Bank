import React, { useState, useEffect } from "react";
import { Search, MapPin, Phone, Calendar, ShieldCheck, RefreshCw, Eye, AlertCircle, BadgeCheck, ChevronDown } from "lucide-react";
import { Donor } from "../types";

interface SearchEngineProps {
  unions: string[];
}

export default function SearchEngine({ unions }: SearchEngineProps) {
  const [selectedBloodGroup, setSelectedBloodGroup] = useState<string>("");
  const [selectedUnion, setSelectedUnion] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [nameSearch, setNameSearch] = useState<string>("");
  const [donors, setDonors] = useState<Donor[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searched, setSearched] = useState<boolean>(false);
  const [isDefaultView, setIsDefaultView] = useState<boolean>(true);

  // States for Number Reveal Modal
  const [revealingNumber, setRevealingNumber] = useState<string | null>(null);
  const [revealedNumber, setRevealedNumber] = useState<string | null>(null);
  const [revealingLoading, setRevealingLoading] = useState<boolean>(false);

  // Helper lists
  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  // Perform search filter fetch
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    setLoading(true);
    setSearched(true);
    
    const isFiltersEmpty = 
      !selectedBloodGroup &&
      !selectedUnion &&
      !onlyAvailable &&
      !nameSearch.trim();

    setIsDefaultView(isFiltersEmpty);
    setRevealedNumber(null);
    setRevealingNumber(null);

    try {
      const params = new URLSearchParams();
      if (selectedBloodGroup) {
        params.append("bloodGroups", selectedBloodGroup);
      }
      if (selectedUnion) {
        params.append("unions", selectedUnion);
      }
      if (onlyAvailable) {
        params.append("available", "true");
      }
      if (nameSearch.trim()) {
        params.append("search", nameSearch.trim());
      }

      const res = await fetch(`/api/donors?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setDonors(data);
      } else {
        console.error("Failed to fetch donor list");
      }
    } catch (err) {
      console.error("Error searching donors:", err);
    } finally {
      setLoading(false);
    }
  };

  // Only trigger initial list of active donors on mount
  useEffect(() => {
    handleSearch();
  }, []);

  // Handle resets
  const handleReset = () => {
    setSelectedBloodGroup("");
    setSelectedUnion("");
    setOnlyAvailable(false);
    setNameSearch("");
    setSearched(false);
    setIsDefaultView(true);
    setRevealedNumber(null);
    setRevealingNumber(null);
  };

  // Securely reveal masked phone number
  const handleRevealNumber = async (phoneNumber: string) => {
    setRevealingNumber(phoneNumber);
    setRevealedNumber(null);
    setRevealingLoading(true);

    try {
      const res = await fetch(`/api/donors/${phoneNumber}/reveal`);
      if (res.ok) {
        const data = await res.json();
        setRevealedNumber(data.phoneNumber);
      } else {
        alert("মোবাইল নম্বর দেখতে সমস্যা হচ্ছে। কাইন্ডলি কিছুক্ষণ পর আবার চেষ্টা করুন।");
      }
    } catch (err) {
      console.error("Error retrieving phone number:", err);
    } finally {
      setRevealingLoading(false);
    }
  };

  return (
    <div className="space-y-6" id="search-engine-section">
      {/* Search Header and Filter Form card */}
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200/80 dark:border-slate-800 p-6 transition-all duration-300 relative overflow-hidden">
        {/* Glow corner inside card */}
        <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-red-500/10 to-transparent pointer-events-none rounded-tr-2xl" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 relative z-10">
          <div>
            <h2 className="text-xl font-bold dark:text-white flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-gradient-to-r from-red-600 to-rose-500 animate-pulse block"></span>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-red-650 to-rose-600 dark:from-white dark:via-red-450 dark:to-rose-450">উন্নত রক্তদাতা খোঁজার ইঞ্জিন (Advanced Donor Search)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              রক্তের গ্রুপ ও ইউনিয়ন ফিল্টার করে নিখুঁতভাবে রক্তদাতা খুঁজে বের করুন।
            </p>
          </div>
          
          <button
            type="button"
            onClick={handleReset}
            className="self-start md:self-auto px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-405 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-750 hover:text-red-600 dark:hover:text-red-400 border border-slate-200 dark:border-slate-700/60 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer hover:scale-[1.01]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            সব ফিল্টার রিসেট করুন
          </button>
        </div>

        <form onSubmit={handleSearch} className="space-y-6 relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            
            {/* 1. Blood Group Select (Dropdown) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-350">
                ব্লাড গ্রুপ সিলেক্ট করুন (Blood Group)
              </label>
              <div className="relative">
                <select
                  value={selectedBloodGroup}
                  onChange={(e) => setSelectedBloodGroup(e.target.value)}
                  className="w-full text-slate-850 dark:text-slate-100 bg-white dark:bg-slate-850 text-xs font-bold pl-3 pr-10 py-3 border border-slate-200 dark:border-slate-750 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors cursor-pointer appearance-none shadow-3xs"
                >
                  <option value="">সকল রক্তের গ্রুপ (All Groups)</option>
                  {bloodGroups.map((g) => (
                    <option key={g} value={g} className="font-bold text-slate-800">
                      {g} রক্তের গ্রুপ
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-455 dark:text-slate-500 pointer-events-none">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* 2. Union / Area Select (Dropdown) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-350">
                ইউনিয়ন / পৌরসভা সিলেক্ট করুন (Union)
              </label>
              <div className="relative">
                <select
                  value={selectedUnion}
                  onChange={(e) => setSelectedUnion(e.target.value)}
                  className="w-full text-slate-855 dark:text-slate-100 bg-white dark:bg-slate-850 text-xs font-bold pl-3 pr-10 py-3 border border-slate-200 dark:border-slate-755 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors cursor-pointer appearance-none shadow-3xs"
                >
                  <option value="">সকল ইউনিয়ন (All Unions)</option>
                  {unions.map((u) => (
                    <option key={u} value={u} className="font-semibold text-slate-800 animate-none">
                      {u} ইউনিয়ন
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-455 dark:text-slate-500 pointer-events-none">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* 3. Live Name/Village Search */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-350">
                নাম বা গ্রাম লিখে খুঁজুন (Name / Village)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={nameSearch}
                  onChange={(e) => setNameSearch(e.target.value)}
                  placeholder="যেমন: কালিপুর, रফিক বা বাগমারা"
                  className="w-full text-slate-805 dark:text-slate-100 bg-white dark:bg-slate-850 text-xs font-bold pl-9 pr-3 py-3 border border-slate-200 dark:border-slate-755 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors shadow-3xs"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-3 border-t border-slate-150 dark:border-slate-850 items-center justify-between font-sans">
            
            {/* 4. Availability Switch inline */}
            <div className="md:col-span-4 flex items-center">
              <button
                type="button"
                onClick={() => setOnlyAvailable(!onlyAvailable)}
                className={`w-full py-2.5 px-4 text-xs font-bold rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  onlyAvailable
                    ? "bg-emerald-500 border-transparent text-white shadow-sm shadow-emerald-500/10"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-655 dark:text-slate-350 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${onlyAvailable ? "bg-white" : "bg-emerald-500"} animate-pulse`}></span>
                শুধুমাত্র প্রস্তুত রক্তদাতা (Only Available)
              </button>
            </div>

            {/* Filter Summary Tags displayed nicely */}
            <div className="md:col-span-5 flex flex-wrap items-center gap-1.5 text-[10px] tracking-wide leading-relaxed">
              <span className="text-slate-400 dark:text-slate-550 font-bold uppercase">সক্রিয় ফিল্টার:</span>
              
              {selectedBloodGroup ? (
                <span className="bg-red-50 dark:bg-red-950/30 text-red-650 dark:text-red-400 border border-red-105 dark:border-red-900/40 px-2 py-0.5 rounded-lg font-bold">
                  গ্রুপ: {selectedBloodGroup}
                </span>
              ) : (
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-555 dark:text-slate-450 px-2 py-0.5 rounded-lg font-semibold animate-none">
                  গ্রুপ: সকল
                </span>
              )}

              {selectedUnion ? (
                <span className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-450 border border-emerald-150 dark:border-emerald-900/40 px-2 py-0.5 rounded-lg font-bold font-sans">
                  ইউনিয়ন: {selectedUnion}
                </span>
              ) : (
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-555 dark:text-slate-450 px-2 py-0.5 rounded-lg font-semibold font-sans animate-none">
                  এলাকা: সকল
                </span>
              )}

              {onlyAvailable && (
                <span className="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-850 px-2 py-0.5 rounded-lg font-extrabold animate-pulse">
                  প্রস্তুত
                </span>
              )}

              {nameSearch.trim() && (
                <span className="bg-slate-100 dark:bg-slate-800 text-slate-750 dark:text-slate-350 px-2 py-0.5 rounded-lg font-bold truncate max-w-[100px]">
                  কীওয়ার্ড: "{nameSearch.trim()}"
                </span>
              )}
            </div>

            {/* Search Submit Button */}
            <div className="md:col-span-3 text-right">
              <button
                type="submit"
                className="w-full md:w-auto ml-auto px-6 py-3 text-xs font-black text-white bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-700 hover:to-amber-600 rounded-xl shadow-md transition-all duration-300 hover:shadow-red-500/20 hover:scale-[1.02] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Search className="w-4 h-4 text-white" />
                অনুসন্ধান করুন
              </button>
            </div>

          </div>
        </form>
      </div>

      {/* Results Header and List */}
      <div>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-500 dark:text-slate-400">রক্তদাতাদের খোঁজ করা হচ্ছে...</p>
          </div>
        ) : (searched || (isDefaultView && donors.length > 0)) ? (
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl transition-colors duration-200">
              <div>
                <h3 className="text-sm font-bold text-slate-750 dark:text-slate-200 flex items-center gap-2">
                  {!isDefaultView ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-red-600 block"></span>
                      অনুসন্ধানের ফলাফল ({donors.length} জন রক্তদাতা পাওয়া গেছে)
                    </>
                  ) : (
                    <>
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse block"></span>
                      আমাদের সক্রিয় রক্তদাতাগণ (নিবন্ধন তালিকা থেকে)
                    </>
                  )}
                </h3>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {!isDefaultView
                    ? "আপনার চিহ্নিত রক্তের গ্রুপ এবং ফিল্টার অনুযায়ী প্রাপ্ত ফলাফল নিম্নে উপস্থাপন করা হলো।"
                    : "ডাтаবেজে নিবন্ধিত সর্বশেষ ডোনারদের তথ্য। নির্দিষ্ট রক্তের গ্রুপ ও ফিল্টারসমূহ সেট করে খুঁজতে উপরের প্যানেল ব্যবহার করুন।"}
                </p>
              </div>
              <span className="text-xs font-bold text-slate-550 dark:text-slate-400 bg-white dark:bg-slate-800 border border-slate-205 dark:border-slate-700 px-3 py-1 rounded-xl self-start sm:self-auto uppercase">
                মোট: {donors.length} জন
              </span>
            </div>

            {donors.length === 0 ? (
              <div className="bg-slate-50/50 dark:bg-slate-900/30 border border-slate-150 dark:border-slate-850 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-2">
                <AlertCircle className="w-8 h-8 text-slate-400 dark:text-slate-600" />
                <p className="text-slate-700 dark:text-slate-300 text-sm font-semibold">কোনো রক্তদাতা খুঁজে পাওয়া যায়নি</p>
                <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm leading-relaxed">
                  আপনার নির্বাচিত রক্তের গ্রুপ বা এলাকার ফিল্টারের শর্তে এই মুহূর্তে কোনো সক্রিয় ডোনার নেই। অনুগ্রহ করে অন্য কোনো রক্তের গ্রুপ বা আশেপাশের ইউনিয়ন সিলেক্ট করে বা ফিল্টার কমিয়ে আবার সার্চ করুন।
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {donors.map((donor) => (
                  <div
                    key={donor.phoneNumber}
                    className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-800 rounded-2xl p-5 shadow-xs hover:shadow-lg hover:shadow-rose-500/5 hover:-translate-y-0.5 transition-all duration-300 relative overflow-hidden flex flex-col justify-between"
                  >
                    {/* Tiny visual gradient dot decoration */}
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 opacity-0 hover:opacity-100 transition-opacity duration-300" />
                    
                    <div>
                      {/* Badge structure */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-600 via-rose-600 to-amber-500 text-white flex items-center justify-center font-black text-sm md:text-base shadow-sm relative shrink-0 transition-transform duration-300 hover:rotate-6">
                            {donor.bloodGroup}
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 dark:text-slate-250 text-sm flex items-center gap-1.5 flex-wrap">
                              {donor.fullName}
                              {donor.isVerified && (
                                <span className="inline-flex items-center gap-0.5 bg-blue-50 dark:bg-blue-950/20 text-[9px] text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/30 px-1.5 py-0.5 rounded-full font-extrabold shadow-3xs" title="Verified Volunteer/Donor">
                                  <BadgeCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 fill-blue-600/10" />
                                  ভেরিফাইড
                                </span>
                              )}
                              {donor.role === "admin" && (
                                <span className="bg-red-50 dark:bg-red-950/20 text-[10px] text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/30 px-1.5 py-0.5 rounded-full font-bold">অ্যাডমিন</span>
                              )}
                            </h4>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                              {donor.union}, {donor.ward} নম্বর ওয়ার্ড, {donor.village}
                            </p>
                          </div>
                        </div>

                        {/* Available switch */}
                        <div className="text-right">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                              donor.available
                                ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-transparent"
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${donor.available ? "bg-emerald-500" : "bg-slate-400 dark:bg-slate-600"}`}></span>
                            {donor.available ? "রক্ত দিতে প্রস্তুত" : "প্রস্তুত নন"}
                          </span>
                        </div>
                      </div>

                      {/* Extra info */}
                      <div className="bg-slate-50 dark:bg-slate-950/50 rounded-xl p-3 space-y-2 mb-4 text-xs">
                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-450">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                            সর্বশেষ রক্তদান:
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-300">
                            {donor.lastDonationDate
                              ? `${donor.lastDonationDate} ${
                                  donor.daysSinceDonation !== null && donor.daysSinceDonation !== undefined
                                    ? `(${donor.daysSinceDonation} দিন আগে)`
                                    : ""
                                }`
                              : "আগে রক্ত দেওয়া হয়নি"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-450">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                            ৩ মাসের স্থায়িত্ব:
                          </span>
                          <span className="font-black text-xs text-red-600 dark:text-red-400">
                            {donor.lastDonationDate
                              ? (donor.daysSinceDonation && donor.daysSinceDonation >= 90)
                                ? "প্রস্তুত (৩ মাস পার হয়েছে)"
                                : "অপেক্ষা কালীন সময়"
                              : "অবিলম্বে প্রস্তুত"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-slate-500 dark:text-slate-450 border-t border-dashed border-slate-200 dark:border-slate-800 pt-1.5 mt-1.5">
                          <span>মোবাইল নম্বর:</span>
                          <span className="font-mono text-slate-700 dark:text-slate-300 font-bold tracking-wide">
                            {donor.maskedPhoneNumber}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* View Button */}
                    <div>
                      <button
                        onClick={() => handleRevealNumber(donor.phoneNumber)}
                        className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:text-white bg-red-50 dark:bg-red-950/20 border border-red-100 dark:border-red-950/40 hover:bg-red-600 dark:hover:bg-red-650 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        মোবাইল নম্বর দেখুন (View Number)
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-slate-50 dark:bg-slate-900/30 rounded-2xl p-12 text-center border border-dashed border-slate-205 dark:border-slate-850">
            <div className="w-12 h-12 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-full flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-750 dark:text-slate-300 mb-1">রক্তদাতা অনুসন্ধান শর্ত নির্বাচন করুন</h3>
            <p className="text-slate-500 dark:text-slate-450 text-xs max-w-sm mx-auto leading-relaxed">
              কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক ডাটাবেজে আপনার কাঙ্ক্ষিত দাতা খুঁজে পেতে উপরে ফিল্টার করুন।
            </p>
          </div>
        )}
      </div>

      {/* Reveal Number Popup Modal */}
      {revealingNumber && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs transition-opacity" id="reveal-number-modal">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-sm overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-white dark:bg-slate-900 p-5 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3 text-left">
              <div className="p-2.5 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl">
                <Phone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-slate-800 dark:text-white tracking-tight leading-none">
                  মোবাইল নম্বর ভিউয়ার (Mobile Number Viewer)
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span className="text-[9px] font-bold text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-400 px-1.5 py-0.5 rounded leading-none">
                    Secured Panel
                  </span>
                  <span className="text-[9px] font-bold text-red-700 bg-red-50 dark:bg-red-950/30 dark:text-red-400 px-1.5 py-0.5 rounded border border-red-100 dark:border-red-950/40 inline-block leading-none">
                    Anti-Spam Filter
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 text-center space-y-4">
              {revealingLoading ? (
                <div className="flex flex-col items-center justify-center space-y-2 py-4">
                  <div className="w-8 h-8 border-3 border-red-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs text-slate-505 dark:text-slate-455">সুরক্ষিতভাবে নম্বর রিভিউল করা হচ্ছে...</p>
                </div>
              ) : revealedNumber ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">রক্তদাতার মোবাইল নম্বর সফলভাবে উন্মোচন করা হয়েছে:</p>
                  
                  {/* Big dynamic calling display */}
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-205 dark:border-slate-800 rounded-xl py-3 px-4 font-mono select-all text-xl font-bold tracking-widest text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1">
                    {revealedNumber}
                  </div>

                  <p className="text-[10px] text-amber-600 dark:text-amber-450 bg-amber-50 dark:bg-amber-950/20 p-2 rounded-lg border border-amber-200 dark:border-amber-900/30 leading-relaxed text-left font-sans">
                    * অনুগ্রহ করে শুধুমাত্র ব্লাড কালেকশনের প্রয়োজনেই যোগাযোগ করুন। অপ্রাসঙ্গিক কথা বা স্প্যামিং করে অন্যদের বিরক্ত করা আইনত দণ্ডনীয়।
                  </p>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      onClick={() => setRevealingNumber(null)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold py-2.5 rounded-xl transition-colors cursor-pointer"
                    >
                      বন্ধ করুন
                    </button>
                    <a
                      href={`tel:${revealedNumber}`}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2.5 rounded-xl transition-colors text-center inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Phone className="w-4 h-4 fill-current" />
                      কল করুন
                    </a>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-red-500">নম্বর রিভিউল করতে ব্যর্থ হয়েছে।</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
