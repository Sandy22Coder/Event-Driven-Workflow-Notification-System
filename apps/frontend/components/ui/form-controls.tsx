import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
const base = "w-full rounded-md border border-slate-300 bg-white/90 px-3 text-sm text-slate-900 outline-none transition duration-200 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-cyan-100/70 disabled:bg-slate-100";
export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) { return <input className={`${base} h-10 ${className}`} {...props} />; }
export function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={`${base} min-h-28 py-2.5 ${className}`} {...props} />; }
export function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) { return <select className={`${base} h-10 ${className}`} {...props} />; }
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) { return <label className="block space-y-1.5"><span className="block text-sm font-medium text-slate-700">{label}</span>{children}{hint ? <span className="block text-xs text-slate-500">{hint}</span> : null}</label>; }
