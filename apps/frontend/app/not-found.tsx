import Link from "next/link";

export default function NotFound() { return <main className="p-10"><h1 className="text-xl font-semibold">Page not found</h1><Link className="mt-4 inline-block text-slate-700 underline" href="/">Return to dashboard</Link></main>; }
