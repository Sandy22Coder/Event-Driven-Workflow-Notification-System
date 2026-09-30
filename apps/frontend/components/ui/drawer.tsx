"use client";
import { X } from "lucide-react";
import type { ReactNode } from "react";
export function Drawer({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/30" role="dialog" aria-modal="true"><div className="h-full w-full max-w-lg overflow-y-auto bg-white shadow-2xl"><header className="sticky top-0 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5"><h2 className="font-semibold text-slate-950">{title}</h2><button onClick={onClose} aria-label="Close details" className="rounded-md p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></header><div className="p-5">{children}</div></div></div>;
}
