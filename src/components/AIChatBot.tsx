import { useState, useRef, useEffect } from "react";
import { MessageSquare, Send, X, Bot } from "lucide-react";

export default function AIChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: "user" | "bot"; text: string }>>([
    { sender: "bot", text: "আসসালামু আলাইকুম! কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংক এআই অ্যাসিস্ট্যান্ট-এ আপনাকে স্বাগতম। রক্তদান বা আমাদের প্ল্যাটফর্ম ব্যবহারের নিয়মাবলী সম্পর্কে যেকোনো তথ্য জানতে নিচে প্রশ্ন করুন।" }
  ]);
  const [inputVal, setInputVal] = useState("");
  const [loading, setLoading] = useState(false);
  const [isAwaitingPhoneNumber, setIsAwaitingPhoneNumber] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const processMessage = async (userMsg: string) => {
    const trimmed = userMsg.trim();
    
    // Check if we are in the middle of password reset flow awaiting phone number
    if (isAwaitingPhoneNumber) {
      const rawPhone = trimmed.replace(/\s+/g, "");
      // simple 11 digit bangladeshi phone number validation
      const isValidPhone = /^01[3-9]\d{8}$/.test(rawPhone);
      if (!isValidPhone) {
        setMessages((prev) => [
          ...prev,
          {
            sender: "bot",
            text: "দুঃখিত, মোবাইল নম্বরটি সঠিক নয়। অনুগ্রহ করে আপনার সঠিক ১১-ডিজিটের নিবন্ধিত মোবাইল নম্বরটি লিখুন (যেমন: 01712345678):"
          }
        ]);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch("/api/forgot-password/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneNumber: rawPhone })
        });

        if (res.ok) {
          setMessages((prev) => [
            ...prev,
            {
              sender: "bot",
              text: `আপনার পাসওয়ার্ড রিসেটের অনুরোধটি সফলভাবে গ্রহণ করা হয়েছে! 😊\n\nমোবাইল নম্বর: **${rawPhone}**\n\nআমাদের অ্যাডমিন আপনার অ্যাকাউন্টটি ভেরিফাই করবেন এবং আপনার পাসওয়ার্ড ডিফল্ট পাসওয়ার্ড **123456** এ রিসেট করে দেবেন। অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করে ডিফল্ট পাসওয়ার্ড দিয়ে লগইন করার চেষ্টা করুন।`
            }
          ]);
          setIsAwaitingPhoneNumber(false);
        } else if (res.status === 444) {
          setMessages((prev) => [
            ...prev,
            {
              sender: "bot",
              text: `দুঃখিত, **${rawPhone}** মোবাইল নম্বরটি দিয়ে আমাদের সিস্টেমে কোনো অ্যাকাউন্ট নিবন্ধিত পাওয়া যায়নি।\n\nদয়া করে সঠিক মোবাইল নম্বরটি আবার প্রদান করুন অথবা নতুন ডোনার হলে সাইন-আপ করতে পারেন।`
            }
          ]);
        } else if (res.status === 403) {
          setMessages((prev) => [
            ...prev,
            {
              sender: "bot",
              text: `দুঃখিত, আপনার অ্যাকাউন্টটি ব্লক করা রয়েছে। দয়া করে সাহায্যের জন্য সরাসরি অ্যাডমিনের সাথে যোগাযোগ করুন।`
            }
          ]);
          setIsAwaitingPhoneNumber(false);
        } else {
          const data = await res.json().catch(() => ({}));
          setMessages((prev) => [
            ...prev,
            {
              sender: "bot",
              text: `অনুরোধ ব্যর্থ হয়েছে: ${data.error || "অজ্ঞাত ত্রুটি"}। দয়া করে আবার চেষ্টা করুন।`
            }
          ]);
        }
      } catch (err) {
        setMessages((prev) => [
          ...prev,
          { sender: "bot", text: "দুঃখিত, সার্ভারের সাথে যোগাযোগ করা যাচ্ছে না। অনুগ্রহ করে একটু পর আবার চেষ্টা করুন।" }
        ]);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Check if the user initiated password reset request
    const isResetRequest = trimmed.includes("পাসওয়ার্ড রিসেট") || 
                           trimmed.toLowerCase().includes("password reset") || 
                           trimmed.toLowerCase().includes("reset password") || 
                           trimmed === "🔑 পাসওয়ার্ড রিসেট" ||
                           trimmed === "রিসেট";
                           
    if (isResetRequest) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "bot",
          text: "পাসওয়ার্ড রিসেটের অনুরোধের প্রক্রিয়া শুরু করা হয়েছে। অনুগ্রহ করে আপনার কালিপুর তারুণ্যের শক্তি ব্লাড ব্যাংকে নিবন্ধিত **১১-ডিজিটের মোবাইল নম্বরটি** (যেমন: 01712345678) নিচে লিখে চ্যাট বক্সে পাঠান:"
        }
      ]);
      setIsAwaitingPhoneNumber(true);
      setLoading(false);
      return;
    }

    // Normal AI chat proxy
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { sender: "bot", text: data.reply }]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "দুঃখিত, সংযোগে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!inputVal.trim()) return;
    const userMsg = inputVal;
    setInputVal("");
    setMessages((prev) => [...prev, { sender: "user", text: userMsg }]);
    setLoading(true);
    await processMessage(userMsg);
  };

  const suggestQuestion = async (q: string) => {
    setMessages((prev) => [...prev, { sender: "user", text: q }]);
    setLoading(true);
    await processMessage(q);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          id="ai-bot-toggle"
        >
          <MessageSquare className="w-5 h-5 fill-current" />
          <span className="font-medium text-xs">রক্তদান তথ্য কুঠির</span>
        </button>
      ) : (
        <div 
          className="bg-white w-[360px] max-w-[calc(100vw-2rem)] h-[480px] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-300"
          id="ai-bot-window"
        >
          {/* Header */}
          <div className="bg-red-600 px-4 py-3 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-6 h-6" />
              <div>
                <h3 className="font-bold text-sm tracking-wide">মাইডোনা এআই</h3>
                <span className="text-[10px] text-red-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse-slow"></span>
                  সক্রিয় আছে
                </span>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-white/85 hover:text-white p-1 rounded-full hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div 
                  className={`max-w-[85%] rounded-2xl px-4 py-2 text-xs whitespace-pre-wrap leading-relaxed shadow-sm ${
                    m.sender === "user" 
                      ? "bg-red-600 text-white rounded-tr-none" 
                      : "bg-white text-slate-800 rounded-tl-none border border-slate-200/50"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white text-red-600 font-medium text-xs rounded-2xl px-4 py-3 rounded-tl-none border border-slate-200/50 animate-pulse flex items-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-red-600 border-t-transparent rounded-full animate-spin"></span>
                  এআই ভাবছে...
                </div>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Suggestions */}
          <div className="px-3 py-2 bg-white border-t border-slate-200 overflow-x-auto whitespace-nowrap flex gap-1.5 scrollbar-none">
            <button
              onClick={() => suggestQuestion("🔑 পাসওয়ার্ড রিসেট")}
              className="px-2.5 py-1 text-[10px] font-bold bg-red-50 hover:bg-red-100 text-red-600 hover:text-red-700 rounded-full border border-red-200 transition-colors cursor-pointer"
            >
              🔑 পাসওয়ার্ড রিসেট
            </button>
            <button
              onClick={() => suggestQuestion("রক্তদানের উপকারিতা কী?")}
              className="px-2.5 py-1 text-[10px] font-medium bg-slate-100 hover:bg-red-50 hover:text-red-600 rounded-full text-slate-600 transition-colors cursor-pointer"
            >
              রক্তদানের উপকারিতা
            </button>
            <button
              onClick={() => suggestQuestion("কারা রক্ত দিতে পারবে?")}
              className="px-2.5 py-1 text-[10px] font-medium bg-slate-100 hover:bg-red-50 hover:text-red-600 rounded-full text-slate-600 transition-colors cursor-pointer"
            >
              যোগ্যতা
            </button>
            <button
              onClick={() => suggestQuestion("কতদিন পর পর রক্ত দেওয়া যায়?")}
              className="px-2.5 py-1 text-[10px] font-medium bg-slate-100 hover:bg-red-50 hover:text-red-650 rounded-full text-slate-600 transition-colors cursor-pointer"
            >
              কতদিন পর পর
            </button>
          </div>

          {/* Form */}
          <div className="p-3 border-t border-slate-200 bg-white flex gap-2">
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder={isAwaitingPhoneNumber ? "নিবন্ধিত ১১-ডিজিটের মোবাইল নম্বর দিন..." : "বাংলায় রক্তদান নিয়ে প্রশ্ন করুন..."}
              className="flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
            <button
              onClick={handleSend}
              disabled={!inputVal.trim() || loading}
              className="bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white p-2.5 rounded-xl flex items-center justify-center transition-colors shadow-md cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
