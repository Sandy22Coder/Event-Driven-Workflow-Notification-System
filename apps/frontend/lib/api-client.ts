import { env } from "./env";

export type ApiResult<T> = { success: true; data: T } | { success: false; error: { code: string; message: string } };

export async function apiClient<T>(path: string, options?: RequestInit): Promise<ApiResult<T>> {
  const response = await fetch(`${env.apiUrl}${path}`, { ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  return response.json() as Promise<ApiResult<T>>;
}
