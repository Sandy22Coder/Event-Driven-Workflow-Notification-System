// Next runs from apps/frontend, while local service configuration lives at the repository root.
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
export const env = { apiUrl } as const;
