import { env } from "./env";
import type { Campaign, EmailDetail, EmailPage, EmailJob, LeadParseResult, QueueStats, Sender, SenderHealth, SlackIntegration, User } from "../types/api";

export type ApiResult<T> = { success: true; data: T } | { success: false; error: { code: string; message: string } };

export class ApiError extends Error { constructor(public status: number, public code: string, message: string) { super(message); } }
export async function apiClient<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${env.apiUrl}${path}`, { ...options, credentials: "include", headers: { "Content-Type": "application/json", ...options.headers } });
  const result = await response.json().catch(() => null) as ApiResult<T> | null;
  if (!response.ok || !result || !result.success) { const error = result && !result.success ? result.error : { code: "NETWORK_ERROR", message: "The request could not be completed." }; throw new ApiError(response.status, error.code, error.message); }
  return result.data;
}
const query = (values: Record<string, string | number | undefined>) => { const params = new URLSearchParams(); Object.entries(values).forEach(([key, value]) => { if (value !== undefined && value !== "") params.set(key, String(value)); }); const value = params.toString(); return value ? `?${value}` : ""; };
export const api = {
  me: () => apiClient<User>("/api/auth/me"), logout: () => apiClient<{ loggedOut: boolean }>("/api/auth/logout", { method: "POST" }), campaigns: () => apiClient<Campaign[]>("/api/campaigns"),
  createCampaign: (body: { name: string; subject: string; body: string; senderId: string; delayMs: number; hourlyLimit: number; startTime?: string }) => apiClient<Campaign>("/api/campaigns", { method: "POST", body: JSON.stringify(body) }), scheduleCampaign: (id: string, body: { senderId: string; recipients: string[] }) => apiClient<{ campaignId: string; createdJobs: number; startTime: string }>(`/api/campaigns/${id}/schedule`, { method: "POST", body: JSON.stringify(body) }),
  parseLeads: (body: { content: string; format: "csv" | "text" }) => apiClient<LeadParseResult>("/api/leads/parse", { method: "POST", body: JSON.stringify(body) }), scheduledEmails: (page = 1) => apiClient<EmailPage>(`/api/emails/scheduled${query({ page })}`), sentEmails: (page = 1) => apiClient<EmailPage>(`/api/emails/sent${query({ page })}`), searchEmails: (values: { q?: string; status?: string; page?: number }) => apiClient<{ items: EmailJob[]; total: number }>(`/api/emails/search${query(values)}`), email: (id: string) => apiClient<EmailDetail>(`/api/emails/${id}`),
  senders: () => apiClient<Sender[]>("/api/senders"), createSender: (body: { name: string; email: string; smtpHost: string; smtpPort: number; smtpUsername: string; smtpPassword: string; hourlyLimit: number }) => apiClient<Sender>("/api/senders", { method: "POST", body: JSON.stringify(body) }), senderHealth: (id: string) => apiClient<SenderHealth>(`/api/senders/${id}/health`), queueStats: () => apiClient<QueueStats>("/api/queue/stats"), slack: () => apiClient<SlackIntegration[]>("/api/integrations/slack"), disconnectSlack: (id: string) => apiClient<{ disconnected: boolean }>("/api/integrations/slack/disconnect", { method: "POST", body: JSON.stringify({ id }) })
};
