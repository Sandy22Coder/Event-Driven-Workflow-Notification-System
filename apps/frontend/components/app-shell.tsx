import type { ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  return <main className="mx-auto min-h-screen max-w-6xl px-6 py-10"><header className="mb-10 border-b border-slate-200 pb-5"><p className="text-sm font-medium text-slate-500">ReachInbox</p><h1 className="mt-1 text-2xl font-semibold">Email operations</h1></header>{children}</main>;
}
