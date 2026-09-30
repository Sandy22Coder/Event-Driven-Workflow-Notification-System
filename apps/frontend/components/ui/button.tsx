import type { ButtonHTMLAttributes } from "react";
type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger"; size?: "sm" | "md" | "icon" };

export function Button({ className = "", variant = "primary", size = "md", ...props }: Props) {
  const variants = { primary: "primary-glow text-white hover:-translate-y-0.5 hover:brightness-110", secondary: "border border-slate-300 bg-white/90 text-slate-700 hover:-translate-y-0.5 hover:border-slate-400 hover:bg-white", ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-950", danger: "bg-rose-600 text-white hover:-translate-y-0.5 hover:bg-rose-700" }; const sizes = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", icon: "h-9 w-9 p-0" };
  return <button className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-200 disabled:opacity-50 disabled:hover:translate-y-0 ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
