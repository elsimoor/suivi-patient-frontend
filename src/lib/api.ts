import type {
  AnalyticsSummary,
  ChecklistActionPayload,
  ChecklistItem,
  CreateFollowUpPayload,
  DentalChartMap,
  DentistProfile,
  DirectoryPatient,
  FollowUp,
  FollowUpMessage,
  FollowUpStatus,
  FollowUpSubmission,
  HealthResponse,
  InboxThread,
  MyPortalFollowUpsResponse,
  NextRoundPayload,
  NextRoundResponse,
  NotificationsResponse,
  PatientLoginResponse,
  PortalFollowUp,
  PortalResponse,
  TimelineResponse,
  UpdateCredentialsPayload,
  UpdateCredentialsResponse,
  UpdateFollowUpStatusPayload,
} from './types';

export const PATIENT_SESSION_TOKEN_KEY = 'suivi_patient_session_token';
export const PATIENT_SESSION_USERNAME_KEY = 'suivi_patient_username';
export const DENTIST_SESSION_TOKEN_KEY = 'suivi_dentist_session_token';
export const DENTIST_SESSION_EMAIL_KEY = 'suivi_dentist_email';
export const DENTIST_SESSION_DISPLAY_NAME_KEY = 'suivi_dentist_display_name';

export function getDentistSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(DENTIST_SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getDentistSessionEmail(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(DENTIST_SESSION_EMAIL_KEY);
  } catch {
    return null;
  }
}

export function getDentistDisplayName(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(DENTIST_SESSION_DISPLAY_NAME_KEY);
  } catch {
    return null;
  }
}

export function setDentistSession(token: string, email: string, displayName?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DENTIST_SESSION_TOKEN_KEY, token);
    window.localStorage.setItem(DENTIST_SESSION_EMAIL_KEY, email);
    if (displayName) {
      window.localStorage.setItem(DENTIST_SESSION_DISPLAY_NAME_KEY, displayName);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearDentistSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DENTIST_SESSION_TOKEN_KEY);
    window.localStorage.removeItem(DENTIST_SESSION_EMAIL_KEY);
    window.localStorage.removeItem(DENTIST_SESSION_DISPLAY_NAME_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getPatientSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(PATIENT_SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getPatientSessionUsername(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(PATIENT_SESSION_USERNAME_KEY);
  } catch {
    return null;
  }
}

export function setPatientSession(token: string, username: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PATIENT_SESSION_TOKEN_KEY, token);
    window.localStorage.setItem(PATIENT_SESSION_USERNAME_KEY, username);
  } catch {
    // ignore storage errors
  }
}

export function clearPatientSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PATIENT_SESSION_TOKEN_KEY);
    window.localStorage.removeItem(PATIENT_SESSION_USERNAME_KEY);
  } catch {
    // ignore storage errors
  }
}

function getPatientSessionHeaders(): Record<string, string> {
  const token = getPatientSessionToken();
  return token ? { 'x-patient-session': token } : {};
}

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
  const needsDentistAuth =
    path.startsWith('/api/follow-ups') ||
    path.startsWith('/api/auth/me') ||
    path.startsWith('/api/notifications/dentist');
  if (needsDentistAuth) {
    const dentistToken = getDentistSessionToken();
    if (dentistToken) {
      headers['Authorization'] = `Bearer ${dentistToken}`;
    }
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
    if (res.status === 401 && needsDentistAuth) {
      clearDentistSession();
    }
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

export async function dentistLogin(
  email: string,
  password: string
): Promise<{ token: string; email: string; role?: string; displayName?: string }> {
  const data = await request<{ token: string; email: string; role?: string; displayName?: string }>(
    '/api/auth/login',
    {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    },
  );
  setDentistSession(data.token, data.email, data.displayName);
  return data;
}

export async function getDentistMe(): Promise<DentistProfile> {
  return request<DentistProfile>('/api/auth/me');
}

export async function getPatientDirectory(): Promise<{ patients: DirectoryPatient[] }> {
  return request<{ patients: DirectoryPatient[] }>('/api/follow-ups/patients/directory');
}

export async function getMessagesInbox(): Promise<{ threads: InboxThread[] }> {
  return request<{ threads: InboxThread[] }>('/api/follow-ups/messages/inbox');
}

export async function getAnalyticsSummary(): Promise<AnalyticsSummary> {
  return request<AnalyticsSummary>('/api/follow-ups/analytics/summary');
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

export async function updateFollowUpCredentials(
  id: string,
  payload: UpdateCredentialsPayload,
): Promise<UpdateCredentialsResponse> {
  return request<UpdateCredentialsResponse>(
    `/api/follow-ups/${encodeURIComponent(id)}/credentials`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
}

export async function sendDentistMessage(
  id: string,
  text: string,
): Promise<{ message: FollowUpMessage; messages: FollowUpMessage[] }> {
  return request<{ message: FollowUpMessage; messages: FollowUpMessage[] }>(
    `/api/follow-ups/${encodeURIComponent(id)}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    },
  );
}

function getAudioExtension(mimeType: string): string {
  const lower = (mimeType || '').toLowerCase();
  if (lower.includes('mp4')) return 'mp4';
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('wav')) return 'wav';
  return 'webm';
}

export async function sendDentistVoiceMessage(
  followUpId: string,
  audioBlob: Blob,
  durationSec: number,
): Promise<{ message: FollowUpMessage; messages: FollowUpMessage[] }> {
  const formData = new FormData();
  const ext = getAudioExtension(audioBlob.type);
  formData.append('audio', audioBlob, `voice-${Date.now()}.${ext}`);
  formData.append('durationSec', String(Math.max(1, Math.round(durationSec))));

  return request<{ message: FollowUpMessage; messages: FollowUpMessage[] }>(
    `/api/follow-ups/${encodeURIComponent(followUpId)}/messages/voice`,
    {
      method: 'POST',
      body: formData,
    },
  );
}

export async function updateFollowUpChecklist(
  id: string,
  payload: ChecklistActionPayload,
): Promise<{ careChecklist: ChecklistItem[] }> {
  return request<{ careChecklist: ChecklistItem[] }>(
    `/api/follow-ups/${encodeURIComponent(id)}/checklist`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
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

export interface SmartLoginResponse extends Partial<PatientLoginResponse> {
  role?: 'dentist' | 'patient';
  dentistToken?: string;
  email?: string;
  displayName?: string;
}

export async function patientLogin(
  username: string,
  password: string,
): Promise<SmartLoginResponse> {
  const res = await request<SmartLoginResponse>('/api/portal/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });
  if (res.role === 'dentist' && res.dentistToken && res.email) {
    setDentistSession(res.dentistToken, res.email, res.displayName);
    return res;
  }
  if (res.sessionToken) {
    setPatientSession(res.sessionToken, res.username || username);
  }
  return res;
}

export async function getMyPortalFollowUps(): Promise<MyPortalFollowUpsResponse> {
  return request<MyPortalFollowUpsResponse>('/api/portal/me/follow-ups', {
    headers: getPatientSessionHeaders(),
  });
}

export async function getPortalFollowUp(token: string): Promise<PortalResponse> {
  const data = await request<PortalResponse | PortalFollowUp>(
    `/api/portal/${encodeURIComponent(token)}`,
    {
      headers: getPatientSessionHeaders(),
    },
  );

  if (data && typeof data === 'object' && 'requiresAuth' in data) {
    if (data.requiresAuth) {
      return {
        requiresAuth: true,
        usernameHint: data.usernameHint,
        patientName: data.patientName,
        status: data.status,
      };
    }
    return {
      requiresAuth: false,
      followUp: data.followUp,
    };
  }

  return {
    requiresAuth: false,
    followUp: data as PortalFollowUp,
  };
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
    headers: getPatientSessionHeaders(),
    body: formData,
  });
}

export async function sendPatientMessage(
  token: string,
  text: string,
): Promise<{ message: FollowUpMessage; messages: FollowUpMessage[] }> {
  return request<{ message: FollowUpMessage; messages: FollowUpMessage[] }>(
    `/api/portal/${encodeURIComponent(token)}/messages`,
    {
      method: 'POST',
      headers: getPatientSessionHeaders(),
      body: JSON.stringify({ text }),
    },
  );
}

export async function sendPatientVoiceMessage(
  token: string,
  audioBlob: Blob,
  durationSec: number,
): Promise<{ message: FollowUpMessage; messages: FollowUpMessage[] }> {
  const formData = new FormData();
  const ext = getAudioExtension(audioBlob.type);
  formData.append('audio', audioBlob, `voice-${Date.now()}.${ext}`);
  formData.append('durationSec', String(Math.max(1, Math.round(durationSec))));

  return request<{ message: FollowUpMessage; messages: FollowUpMessage[] }>(
    `/api/portal/${encodeURIComponent(token)}/messages/voice`,
    {
      method: 'POST',
      headers: getPatientSessionHeaders(),
      body: formData,
    },
  );
}

export async function togglePatientChecklistItem(
  token: string,
  itemId: string,
  completed: boolean,
): Promise<{ careChecklist: ChecklistItem[] }> {
  return request<{ careChecklist: ChecklistItem[] }>(
    `/api/portal/${encodeURIComponent(token)}/checklist/${encodeURIComponent(itemId)}`,
    {
      method: 'PATCH',
      headers: getPatientSessionHeaders(),
      body: JSON.stringify({ completed }),
    },
  );
}

export async function getDentistNotifications(): Promise<NotificationsResponse> {
  return request<NotificationsResponse>('/api/notifications/dentist');
}

export async function markDentistNotificationsRead(
  id?: string,
): Promise<{ ok: true; unreadCount: number }> {
  return request<{ ok: true; unreadCount: number }>('/api/notifications/dentist/read', {
    method: 'PATCH',
    body: JSON.stringify(id ? { id } : {}),
  });
}

export async function getPatientNotifications(): Promise<NotificationsResponse> {
  return request<NotificationsResponse>('/api/notifications/patient', {
    headers: getPatientSessionHeaders(),
  });
}

export async function markPatientNotificationsRead(
  id?: string,
): Promise<{ ok: true; unreadCount: number }> {
  return request<{ ok: true; unreadCount: number }>('/api/notifications/patient/read', {
    method: 'PATCH',
    headers: getPatientSessionHeaders(),
    body: JSON.stringify(id ? { id } : {}),
  });
}

export async function getFollowUpTimeline(id: string): Promise<TimelineResponse> {
  return request<TimelineResponse>(
    `/api/follow-ups/${encodeURIComponent(id)}/timeline`,
  );
}

export async function requestNextRound(
  id: string,
  payload: NextRoundPayload,
): Promise<NextRoundResponse> {
  return request<NextRoundResponse>(
    `/api/follow-ups/${encodeURIComponent(id)}/next-round`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  );
}

export async function updateFollowUpDentalChart(
  followUpId: string,
  dentalChart: DentalChartMap,
): Promise<{ followUp?: FollowUp; dentalChart: DentalChartMap }> {
  return request<{ followUp?: FollowUp; dentalChart: DentalChartMap }>(
    `/api/follow-ups/${encodeURIComponent(followUpId)}/dental-chart`,
    {
      method: 'PUT',
      body: JSON.stringify({ dentalChart }),
    },
  );
}
