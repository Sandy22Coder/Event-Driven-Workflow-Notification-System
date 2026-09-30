import type { EmailStatus } from "../../types/api";
const style: Record<EmailStatus, string> = { QUEUED: "bg-slate-100 text-slate-700", DELAYED: "bg-amber-50 text-amber-800", RATE_LIMITED: "bg-orange-50 text-orange-800", PROCESSING: "bg-indigo-50 text-indigo-700", SENT: "bg-emerald-50 text-emerald-700", FAILED: "bg-rose-50 text-rose-700" };
export function StatusBadge({ status }: { status: EmailStatus }) { return <span className={`inline-flex rounded px-2 py-1 text-xs font-medium animate-[float-in_180ms_ease-out] ${style[status]}`}>{status.replace("_", " ")}</span>; }
export function Skeleton({ className = "" }: { className?: string }) { return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />; }
