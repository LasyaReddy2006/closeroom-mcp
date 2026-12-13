import type { McpActivityEvent, Proposal } from '../../shared/types.js';

export interface AuthUser {
  email: string;
  name: string;
  company: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {})
    },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getMe: () => request<{ user: AuthUser | null }>('/api/auth/me'),
  getDemoHint: () => request<{ email: string; password: string }>('/api/auth/demo-hint'),
  login: (email: string, password: string) =>
    request<{ user: AuthUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  listProposals: (status?: string) =>
    request<{ proposals: Proposal[] }>(status ? `/api/proposals?status=${encodeURIComponent(status)}` : '/api/proposals'),
  getProposal: (idOrSlug: string) =>
    request<{ proposal: Proposal }>(`/api/proposals/${encodeURIComponent(idOrSlug)}`),
  createProposal: (payload: Partial<Proposal>) =>
    request<{ proposal: Proposal }>('/api/proposals', {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  updateProposal: (idOrSlug: string, payload: Partial<Proposal>) =>
    request<{ proposal: Proposal }>(`/api/proposals/${encodeURIComponent(idOrSlug)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload)
    }),
  deleteProposal: (idOrSlug: string) =>
    request<{ ok: boolean }>(`/api/proposals/${encodeURIComponent(idOrSlug)}`, {
      method: 'DELETE'
    }),
  postVendorComment: (idOrSlug: string, payload: { authorName: string; sectionTitle?: string; message: string }) =>
    request<{ proposal: Proposal }>(`/api/proposals/${encodeURIComponent(idOrSlug)}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  getMcpActivity: () => request<{ activity: McpActivityEvent[] }>('/api/mcp-activity'),

  // Public Client Routes
  getPublicProposal: (slug: string) =>
    request<{ proposal: Proposal }>(`/api/public/proposals/${encodeURIComponent(slug)}`),
  recordPublicView: (slug: string) =>
    request<{ viewCount: number }>(`/api/public/proposals/${encodeURIComponent(slug)}/view`, {
      method: 'POST'
    }),
  postClientComment: (slug: string, payload: { authorName: string; sectionTitle?: string; message: string }) =>
    request<{ proposal: Proposal }>(`/api/public/proposals/${encodeURIComponent(slug)}/comments`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  approveProposal: (
    slug: string,
    payload: {
      signerName: string;
      signerEmail: string;
      signerTitle: string;
      selectedTierId?: string;
      selectedAddonIds?: string[];
      note?: string;
    }
  ) =>
    request<{ proposal: Proposal }>(`/api/public/proposals/${encodeURIComponent(slug)}/approve`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  requestChanges: (slug: string, payload: { authorName: string; message: string }) =>
    request<{ proposal: Proposal }>(`/api/public/proposals/${encodeURIComponent(slug)}/request-changes`, {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};

