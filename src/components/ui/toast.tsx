"use client";
import React, { createContext, useContext, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { X, CheckCircle, AlertCircle, Info, Coins } from "lucide-react";

type ToastType = "success" | "error" | "info" | "points" | "warning";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastContextValue {
  addToast: (opts: { type: ToastType; message: string }) => void;
  toast: (opts: { type: ToastType; message: string }) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (opts: { type: ToastType; message: string }) => {
      const id = Math.random().toString(36).slice(2);
      setToasts((prev) => [...prev.slice(-3), { ...opts, id }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  const ctx: ToastContextValue = {
    addToast,
    toast: addToast,
    success: (message) => addToast({ type: "success", message }),
    error: (message) => addToast({ type: "error", message }),
    info: (message) => addToast({ type: "info", message }),
  };

  const icons: Record<ToastType, React.ReactNode> = {
    success: <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />,
    error: <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />,
    info: <Info className="h-4 w-4 text-blue-500 shrink-0" />,
    points: <Coins className="h-4 w-4 text-orange-400 shrink-0" />,
    warning: <AlertCircle className="h-4 w-4 text-yellow-500 shrink-0" />,
  };

  const borders: Record<ToastType, string> = {
    success: "border-l-green-500",
    error: "border-l-red-500",
    info: "border-l-blue-500",
    points: "border-l-orange-400",
    warning: "border-l-yellow-500",
  };

  return (
    <ToastContext.Provider value={ctx}>
      {children}
      <div className="fixed bottom-20 right-4 z-[9999] flex flex-col gap-2 md:bottom-6 md:right-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              "flex items-center gap-3 min-w-[280px] max-w-sm bg-white border border-gray-200 rounded-xl p-4 shadow-xl border-l-4",
              borders[t.type]
            )}
            style={{ animation: "slideInRight 0.3s ease-out" }}
          >
            {icons[t.type]}
            <p className="text-sm font-medium text-gray-800 flex-1">{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              className="text-gray-400 hover:text-gray-600 ml-1"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <style>{`
        @keyframes slideInRight {
          from { opacity: 0; transform: translateX(100%); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
