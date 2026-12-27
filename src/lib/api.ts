import type {
  CreateFollowUpPayload,
  FollowUp,
  FollowUpStatus,
  FollowUpSubmission,
  HealthResponse,
  PortalFollowUp,
  UpdateFollowUpStatusPayload,
} from './types';

export function getApiBaseUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:4002`;
  }
  return 'http://localhost:4002';
}

export function getMediaUrl(url?: string | null): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) {
    return url;
  }
  const base = getApiBaseUrl();
  const normalized = url.startsWith('/') ? url : `/${url}`;
  return `${base}${normalized}`;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getApiBaseUrl()}${path}`;
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const headers: Record<string, string> = {};

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (init?.headers) {
    Object.assign(headers, init.headers);
  }

  const res = await fetch(url, {
    ...init,
    headers,
    cache: 'no-store',
  });

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const errObj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
    const msg =
      (errObj && (typeof errObj.error === 'string' ? errObj.error : typeof errObj.message === 'string' ? errObj.message : null)) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }

  return data as T;
}

export async function getHealth(): Promise<HealthResponse> {
  return request<HealthResponse>('/api/health');
}

export async function listFollowUps(params?: {
  status?: FollowUpStatus | 'all';
  search?: string;
}): Promise<FollowUp[]> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'all') {
    qs.set('status', params.status);
  }
  if (params?.search && params.search.trim()) {
    qs.set('search', params.search.trim());
  }
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const data = await request<FollowUp[] | { followUps?: FollowUp[]; items?: FollowUp[]; data?: FollowUp[] }>(
    `/api/follow-ups${suffix}`,
  );
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.followUps)) return data.followUps;
  if (data && Array.isArray(data.items)) return data.items;
  if (data && Array.isArray(data.data)) return data.data;
  return [];
}

export async function createFollowUp(payload: CreateFollowUpPayload): Promise<FollowUp> {
  const data = await request<FollowUp | { followUp: FollowUp }>('/api/follow-ups', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (data && typeof data === 'object' && 'followUp' in data && data.followUp) {
    return data.followUp;
  }
  return data as FollowUp;
}

export async function getFollowUp(id: string): Promise<FollowUp> {
  const data = await request<FollowUp | { followUp: FollowUp }>(`/api/follow-ups/${encodeURIComponent(id)}`);
  if (data && typeof data === 'object' && 'followUp' in data && data.followUp) {
    return data.followUp;
  }
  return data as FollowUp;
}

export async function updateFollowUpStatus(
  id: string,
  payload: UpdateFollowUpStatusPayload,
): Promise<FollowUp> {
  const data = await request<FollowUp | { followUp: FollowUp }>(
    `/api/follow-ups/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  if (data && typeof data === 'object' && 'followUp' in data && data.followUp) {
    return data.followUp;
  }
  return data as FollowUp;
}

export async function regenerateFollowUpLink(
  id: string,
): Promise<{ followUp?: FollowUp; magicToken?: string; magicLink?: string; expiresAt?: string }> {
  return request(`/api/follow-ups/${encodeURIComponent(id)}/regenerate-link`, {
    method: 'POST',
  });
}

export async function deleteFollowUp(id: string): Promise<{ deleted?: boolean; message?: string }> {
  return request(`/api/follow-ups/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function getPortalFollowUp(token: string): Promise<PortalFollowUp> {
  const data = await request<PortalFollowUp | { followUp: PortalFollowUp }>(
    `/api/portal/${encodeURIComponent(token)}`,
  );
  if (data && typeof data === 'object' && 'followUp' in data && data.followUp) {
    return data.followUp;
  }
  return data as PortalFollowUp;
}

export async function submitPortalFollowUp(
  token: string,
  formData: FormData,
): Promise<{
  success?: boolean;
  submission?: FollowUpSubmission;
  status?: FollowUpStatus;
  message?: string;
}> {
  return request(`/api/portal/${encodeURIComponent(token)}/submit`, {
    method: 'POST',
    body: formData,
  });
}
