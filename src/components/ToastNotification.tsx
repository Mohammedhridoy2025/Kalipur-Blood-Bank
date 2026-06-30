import React, { useEffect } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export interface ToastMessage {
  id: string;
  message: string;
  type: "success" | "error" | "warning" | "info";
}

interface ToastNotificationProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export default function ToastNotification({ toasts, onDismiss }: ToastNotificationProps) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}

interface ToastItemProps {
  key?: string;
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: ToastItemProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const config = {
    success: {
      bg: "bg-emerald-50 border-emerald-200 text-emerald-800",
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
      title: "সফল হয়েছে"
    },
    error: {
      bg: "bg-rose-50 border-rose-200 text-rose-800",
      icon: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
      title: "ত্রুটি"
    },
    warning: {
      bg: "bg-amber-50 border-amber-200 text-amber-800",
      icon: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
      title: "সতর্কতা"
    },
    info: {
      bg: "bg-sky-50 border-sky-200 text-sky-800",
      icon: <CheckCircle2 className="w-5 h-5 text-sky-500 shrink-0" />, // Use standard CheckCircle2 or style info
      title: "তথ্য"
    }
  }[toast.type];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 350, damping: 25 }}
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg ${config.bg} relative overflow-hidden`}
    >
      {/* Icon */}
      {config.icon}

      {/* Message and Title */}
      <div className="flex-grow pr-4">
        <h4 className="text-xs font-extrabold tracking-tight uppercase opacity-90 mb-0.5">
          {config.title}
        </h4>
        <p className="text-xs font-semibold leading-relaxed">
          {toast.message}
        </p>
      </div>

      {/* Manual close button */}
      <button
        onClick={() => onDismiss(toast.id)}
        className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 rounded-lg hover:bg-black/5 shrink-0"
        aria-label="Close"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Micro Progress Bar Animation */}
      <motion.div
        initial={{ width: "100%" }}
        animate={{ width: "0%" }}
        transition={{ duration: 4.5, ease: "linear" }}
        className="absolute bottom-0 left-0 h-1 bg-current opacity-20"
      />
    </motion.div>
  );
}
