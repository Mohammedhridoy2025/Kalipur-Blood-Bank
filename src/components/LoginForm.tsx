import React, { useState, useEffect } from "react";
import { LogIn, Lock, Phone, Eye, EyeOff, KeyRound, ChevronLeft, MessageSquare, Check, RefreshCw } from "lucide-react";
import { Donor } from "../types";
import { initializeApp, getApps } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from "firebase/auth";

interface LoginFormProps {
  onSuccess: (donor: Donor) => void;
  onToggleRegister: () => void;
}

export default function LoginForm({ onSuccess, onToggleRegister }: LoginFormProps) {
  // Login states
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Forgot password flow states
  const [step, setStep] = useState<"login" | "forgot_phone" | "forgot_otp" | "forgot_reset">("login");
  const [forgotPhone, setForgotPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  
  // Simulated SMS panel for visual verification code
  const [simulatedSMS, setSimulatedSMS] = useState<{
    phone: string;
    code: string;
    timestamp: string;
  } | null>(null);

  // Client Firebase Auth states
  const [firebaseAuth, setFirebaseAuth] = useState<any>(null);
  const [recaptchaVerifier, setRecaptchaVerifier] = useState<any>(null);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [isUsingRealFirebaseSMS, setIsUsingRealFirebaseSMS] = useState(false);
  const [firebaseIdToken, setFirebaseIdToken] = useState<string>("");

  useEffect(() => {
    const initFirebase = async () => {
      try {
        const res = await fetch("/api/firebase-config");
        if (res.ok) {
          const config = await res.json();
          let app;
          if (getApps().length === 0) {
            app = initializeApp(config);
          } else {
            app = getApps()[0];
          }
          const auth = getAuth(app);
          // Set standard language to Bengali for Firebase SMS OTP messages
          auth.languageCode = "bn";
          setFirebaseAuth(auth);
        }
      } catch (err) {
        console.error("Client Firebase Init failed:", err);
      }
    };
    initFirebase();
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const rawPhone = phoneNumber.trim().replace(/\s+/g, "");
    if (!rawPhone || !password) {
      return setErrorMsg("মোবাইল নম্বর এবং পাসওয়ার্ড পূরণ করুন।");
    }

    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: rawPhone, password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        onSuccess(data.user);
      } else {
        setErrorMsg(data.error || "মোবাইল নম্বর অথবা পাসওয়ার্ডটি সঠিক নয়।");
      }
    } catch (err) {
      setErrorMsg("সার্ভারের সাথে সংযোগ ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // 1. Phone submission (Initiate reset)
  const handleInitiateReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    
    const rawPhone = forgotPhone.trim().replace(/\s+/g, "");
    if (!rawPhone) {
      return setErrorMsg("আপনার নিবন্ধিত মোবাইল নম্বরটি লিখুন।");
    }

    setLoading(true);

    try {
      // Step A: First verify phone existence via backend database
      const res = await fetch("/api/forgot-password/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: rawPhone }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setLoading(false);
        return setErrorMsg(data.error || "মোবাইল নম্বরটি ডাটাবেজে পাওয়া যায়নি।");
      }

      // Step B: Attempt client-side Real Firebase Phone Auth SMS
      let firebaseSMSSentSucceeded = false;
      if (firebaseAuth) {
        try {
          // Normalize to E.164 (Bangladesh code is +88)
          const e164Phone = rawPhone.startsWith("+") 
            ? rawPhone 
            : (rawPhone.startsWith("0") ? "+88" + rawPhone : "+88" + rawPhone);

          // Render Recaptcha
          let verifier = recaptchaVerifier;
          if (!verifier) {
            // Setup target container widget dynamically so it stays fresh
            let widget = document.getElementById("recaptcha-widget");
            if (!widget) {
              const rootContainer = document.getElementById("recaptcha-container");
              if (rootContainer) {
                widget = document.createElement("div");
                widget.id = "recaptcha-widget";
                rootContainer.appendChild(widget);
              }
            }
            verifier = new RecaptchaVerifier(firebaseAuth, "recaptcha-widget", {
              size: "invisible",
              callback: (response: any) => {
                console.log("reCAPTCHA solved:", response);
              }
            });
            setRecaptchaVerifier(verifier);
          }

          const confirmation = await signInWithPhoneNumber(firebaseAuth, e164Phone, verifier);
          setConfirmationResult(confirmation);
          setIsUsingRealFirebaseSMS(true);
          firebaseSMSSentSucceeded = true;
          setSuccessMsg("আপনার মোবাইলে Firebase-এর ফ্রী এসএমএস (SMS) গেটওয়ের মাধ্যমে ওটিপি পাঠানো হয়েছে!");
          setStep("forgot_otp");
        } catch (fbErr: any) {
          console.warn("Real Firebase SMS failed, falling back to simulator gateway:", fbErr);
          // Clean up recaptcha widget on failure to avoid duplicate ID issues on retry
          try {
            const widget = document.getElementById("recaptcha-widget");
            if (widget) widget.remove();
            setRecaptchaVerifier(null);
          } catch (e) {}
        }
      }

      // Step C: Fallback to simulated OTP mechanism if Real SMS is unavailable / bypassed
      if (!firebaseSMSSentSucceeded) {
        setIsUsingRealFirebaseSMS(false);
        setSuccessMsg(data.message + " (স্যান্ডবক্স ওটিপি সিমুলেটর সক্রিয়)");
        if (data.devCode) {
          setSimulatedSMS({
            phone: rawPhone,
            code: data.devCode,
            timestamp: new Date().toLocaleTimeString(),
          });
        }
        setStep("forgot_otp");
      }
    } catch (err) {
      setErrorMsg("অনুরোধটি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // 2. OTP Code submission (Verify OTP)
  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const cleanCode = otpCode.trim();
    if (!cleanCode) {
      return setErrorMsg("ভেরিফিকেশন কোডটি প্রদান করুন।");
    }

    setLoading(true);

    try {
      if (isUsingRealFirebaseSMS && confirmationResult) {
        // Use Real Firebase Auth Verification
        try {
          const userCredential = await confirmationResult.confirm(cleanCode);
          // Successfully verified! Obtain Firebase ID Token
          const idToken = await userCredential.user.getIdToken();
          setFirebaseIdToken(idToken);
          setSuccessMsg("রিয়েল Firebase ওটিপি সফলভাবে ভেরিফাই হয়েছে! পাসওয়ার্ড পরিবর্তন করুন।");
          setStep("forgot_reset");
        } catch (fbVerifyErr: any) {
          setErrorMsg("Firebase ওটিপি কোডটি সঠিক নয় অথবা মেয়াদ উত্তীর্ণ হয়েছে।");
        }
      } else {
        // Fallback or Sandbox Simulator Verification
        const res = await fetch("/api/forgot-password/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneNumber: forgotPhone.trim().replace(/\s+/g, ""), code: cleanCode }),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setSuccessMsg(data.message);
          setStep("forgot_reset");
        } else {
          setErrorMsg(data.error || "ভেরিফিকেশন কোডটি সঠিক নয়।");
        }
      }
    } catch (err) {
      setErrorMsg("কোডটি যাচাই করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  // 3. New password submission (Confirm reset)
  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!newPassword || !confirmPassword) {
      return setErrorMsg("সবগুলো তথ্য পূরণ করুন।");
    }

    if (newPassword.length < 6) {
      return setErrorMsg("পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।");
    }

    if (newPassword !== confirmPassword) {
      return setErrorMsg("দুইটি পাসওয়ার্ড মিলছে না। অনুগ্রহ করে চেক করুন।");
    }

    setLoading(true);

    try {
      const payload: any = {
        phoneNumber: forgotPhone.trim().replace(/\s+/g, ""),
        code: otpCode.trim(),
        newPassword,
      };

      if (isUsingRealFirebaseSMS && firebaseIdToken) {
        payload.firebaseIdToken = firebaseIdToken;
      }

      const res = await fetch("/api/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // Signs out the user on client-side firebase auth to keep it clean
        if (firebaseAuth) {
          try {
            await firebaseAuth.signOut();
          } catch (e) {}
        }
        
        // Redirect back to login with success
        alert("পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে! নতুন পাসওয়ার্ড দিয়ে লগইন করুন।");
        setPhoneNumber(forgotPhone);
        setForgotPhone("");
        setOtpCode("");
        setNewPassword("");
        setConfirmPassword("");
        setSimulatedSMS(null);
        setFirebaseIdToken("");
        setStep("login");
      } else {
        setErrorMsg(data.error || "পাসওয়ার্ড পরিবর্তন করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      setErrorMsg("সার্ভারের সাথে সংযোগ ব্যাহত হয়েছে। পুনরায় চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setErrorMsg("");
    setSuccessMsg("");
    setStep("login");
  };

  return (
    <div className="space-y-4 max-w-sm mx-auto" id="login-container">
      
      {/* Simulated SMS Alert Box (Crucial for sandbox preview experience) */}
      {simulatedSMS && step === "forgot_otp" && (
        <div className="bg-amber-50 dark:bg-amber-950/45 border-2 border-dashed border-amber-300 dark:border-amber-850 rounded-2xl p-4 shadow-sm animate-in fade-in slide-in-from-top-4 duration-300" id="sms-simulator-box">
          <div className="flex items-center gap-2 mb-2 text-amber-850 dark:text-amber-400 font-bold text-xs uppercase tracking-wide">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            <MessageSquare className="w-4 h-4 ml-0.5" />
            সিমুলেটর নোটিফিকেশন (SMS Simulator)
          </div>
          <div className="text-slate-800 dark:text-slate-205 text-xs space-y-1.5 font-sans">
            <p className="font-semibold leading-relaxed">
              মোবাইলে পাঠানো এসএমএস বার্তা:
            </p>
            <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/40 p-2.5 rounded-xl font-mono text-[11px] leading-relaxed shadow-3xs text-left text-slate-705 dark:text-slate-300">
              <span className="text-slate-400 dark:text-slate-500 block text-[9px] mb-1 font-sans">প্রেরক: KT SBB OPT • {simulatedSMS.timestamp}</span>
              কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক পাসওয়ার্ড রিসেট ভেরিফিকেশন কোড: <strong className="text-red-650 dark:text-red-400 bg-red-50 dark:bg-red-950/45 px-1.5 py-0.5 rounded text-sm border border-red-200/50 dark:border-red-900/30 font-bold select-all">{simulatedSMS.code}</strong>. কোডটির মেয়াদ ১০ মিনিট।
            </div>
            <p className="text-[10px] text-amber-600 dark:text-amber-450 italic">
              * টেস্ট গ্রাউন্ড সুবিধার্থে এই কোডটি কপি করে নিচের ঘরে প্রদান করুন।
            </p>
          </div>
        </div>
      )}

      {/* Main Form container */}
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 md:p-8 transition-colors duration-200 relative overflow-hidden" id="login-form-section">
        {/* Colorful top gradient line */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />
        
        {/* Render LOGIN Step */}
        {step === "login" && (
          <>
            <div className="text-center mb-6">
              <div className="w-12 h-12 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center mx-auto mb-3 border border-red-100 dark:border-red-900/40 shadow-xs">
                <LogIn className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-xl font-bold text-slate-800 dark:text-white">অ্যাকাউন্টে লগইন করুন</h2>
              <p className="text-xs text-slate-400 dark:text-slate-450 mt-1 leading-relaxed">
                ডোনার প্রোফাইল বা অ্যাডমিন ড্যাশবোর্ড ম্যানেজ করতে লগইন করুন।
              </p>
            </div>

            {errorMsg && (
              <div className="bg-red-50 dark:bg-rose-955/20 border border-red-250 dark:border-rose-900/40 text-red-600 dark:text-rose-400 text-xs py-3 px-4 rounded-xl mb-4 leading-relaxed">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {/* Phone number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  মোবাইল নম্বর <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  required
                  maxLength={11}
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="উদা: 01712345678"
                  className="w-full text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/55 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white font-mono"
                />
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-slate-400" />
                    পাসওয়ার্ড <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg("");
                      setForgotPhone(phoneNumber);
                      setStep("forgot_phone");
                    }}
                    className="text-[11px] font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer bg-transparent border-none p-0"
                  >
                    পাসওয়ার্ড ভুলে গেছেন?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="পাসওয়ার্ড লিখুন"
                    className="w-full text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm pl-3.5 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/55 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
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

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 hover:from-red-700 hover:to-amber-600 text-white font-bold py-3 px-4 rounded-xl shadow-md hover:shadow-red-500/20 transition-all duration-300 flex items-center justify-center gap-2 text-xs mt-2 cursor-pointer hover:scale-[1.01]"
              >
                {loading ? (
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    লগইন করুন
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-500 dark:text-slate-400 pt-2">
                নতুন ডোনার?{" "}
                <button
                  type="button"
                  onClick={onToggleRegister}
                  className="text-red-600 dark:text-red-400 font-bold hover:underline cursor-pointer bg-transparent border-none p-0"
                >
                  এখানে নিবন্ধন করুন
                </button>
              </p>
            </form>
          </>
        )}

        {/* Render FORGOT_PHONE Step */}
        {step === "forgot_phone" && (
          <>
            <div className="text-left mb-5">
              <button
                type="button"
                onClick={handleBackToLogin}
                className="inline-flex items-center gap-1 text-xs font-bold text-slate-505 dark:text-slate-405 hover:text-red-600 mb-3 bg-transparent border-none p-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                লগইনে ফিরে যান
              </button>
              <div className="w-12 h-12 bg-red-50 dark:bg-red-955/30 text-red-600 dark:text-red-400 rounded-xl flex items-center justify-center mb-3 border border-red-100 dark:border-red-955/40 shadow-3xs">
                <KeyRound className="w-6 h-6 animate-pulse" />
              </div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">পাসওয়ার্ড রিসেট নির্দেশিকা</h2>
              <p className="text-xs text-slate-400 dark:text-slate-455 mt-1 leading-relaxed animate-fade-in">
                আমাদের ওটিপি সিকিউরিটি গেটওয়ে সিস্টেম পরিবর্তন করা হয়েছে। এখন থেকে আপনি চ্যাট বক্সের মাধ্যমে খুব সহজে সরাসরি পাসওয়ার্ড রিসেট করতে পারবেন।
              </p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-150 dark:border-slate-705/60 p-4 rounded-2xl text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed space-y-3">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                পাসওয়ার্ড পরিবর্তন করতে নিচের সহজ নিয়ম অনুসরণ করুন:
              </p>
              <ol className="list-decimal pl-4.5 space-y-2 text-slate-600 dark:text-slate-400 font-medium">
                <li>নিচে দেওয়া <span className="text-red-600 dark:text-red-405 font-bold">"চ্যাট অ্যাসিস্ট্যান্ট ওপেন করুন"</span> বোতামে ক্লিক করুন।</li>
                <li>চ্যাট ডায়ালগে থাকা <span className="text-red-600 dark:text-red-405 font-bold">"🔑 পাসওয়ার্ড রিসেট"</span> সাজেশন বোতামে ক্লিক করুন।</li>
                <li>আপনার ১১-ডিজিটের নিবন্ধিত মোবাইল নম্বরটি প্রদান করুন।</li>
                <li>অনুরোধটি সরাসরি অ্যাডমিন প্যানেলে জমা হবে এবং অ্যাডমিন আপনার অ্যাকাউন্টটি ডিফল্ট পাসওয়ার্ড <span className="font-bold underline">123456</span> এ রিসেট করে দেবেন এবং আপনি এটি দিয়ে লগইন করতে পারবেন।</li>
              </ol>
            </div>

            <button
              type="button"
              onClick={() => {
                const toggleBtn = document.getElementById("ai-bot-toggle");
                if (toggleBtn) {
                  toggleBtn.click();
                } else {
                  alert("অনুগ্রহ করে নিচের ডান কোণে অবস্থিত 'রক্তদান তথ্য কুঠির' আইকনে ক্লিক করুন।");
                }
              }}
              className="w-full mt-4 bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5 text-xs cursor-pointer"
            >
              <MessageSquare className="w-4.5 h-4.5 fill-current animate-bounce-slow" />
              চ্যাট অ্যাসিস্ট্যান্ট ওপেন করুন
            </button>
          </>
        )}
      </div>
    </div>
  );
}
