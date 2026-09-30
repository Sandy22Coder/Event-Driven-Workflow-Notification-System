"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <main className="p-10"><h1 className="text-xl font-semibold">Something went wrong</h1><button className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-white" onClick={reset}>Try again</button></main>;
}
