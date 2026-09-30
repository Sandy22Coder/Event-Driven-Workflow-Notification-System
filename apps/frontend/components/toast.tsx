"use client";
import { CheckCircle2, XCircle, X } from "lucide-react";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
type Toast = { id: number; message: string; tone: "success" | "error" };
const ToastContext = createContext<{ show: (message: string, tone?: Toast["tone"]) => void } | null>(null);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const show = useCallback((message: string, tone: Toast["tone"] = "success") => { const id = Date.now(); setToasts((current) => [...current, { id, message, tone }]); window.setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), 4500); }, []);
  return <ToastContext.Provider value={{ show }}>{children}<div className="fixed bottom-4 right-4 z-[60] space-y-2" aria-live="polite">{toasts.map((toast) => <div key={toast.id} className="toast-in flex w-[min(24rem,calc(100vw-2rem))] items-center gap-3 rounded-md border border-slate-200 bg-white p-3 shadow-lg"><span className={toast.tone === "success" ? "text-emerald-600" : "text-rose-600"}>{toast.tone === "success" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}</span><p className="flex-1 text-sm text-slate-700">{toast.message}</p><button onClick={() => setToasts((current) => current.filter((item) => item.id !== toast.id))} aria-label="Dismiss notification" className="text-slate-400 hover:text-slate-700"><X size={16} /></button></div>)}</div></ToastContext.Provider>;
}
export function useToast() { const value = useContext(ToastContext); if (!value) throw new Error("useToast must be used within ToastProvider"); return value; }
