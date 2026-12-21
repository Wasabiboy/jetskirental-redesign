export interface CatalogTier {
  id: number;
  slug: string;
  label: string;
  duration_minutes: number;
  price_nzd: number;
  max_riders: number;
  is_best_value: boolean;
  sort_order: number;
}

export interface CatalogExtra {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  price_nzd: number;
  price_unit: 'hire' | 'hour';
  sort_order: number;
}

export interface CatalogSettings {
  bond_per_ski_nzd: number;
  online_cutoff_days: number;
  operating_hours_start: string;
  operating_hours_end: string;
  slot_interval_minutes: number;
  active_fleet_count: number;
  timezone: string;
  currency: string;
  phone: string;
  email: string;
}

export interface CatalogResponse {
  tiers: CatalogTier[];
  extras: CatalogExtra[];
  settings: CatalogSettings;
  source: string;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getCatalog: () => request<CatalogResponse>('/api/catalog'),
  getAvailability: (params: {
    date: string;
    ski_count: number;
    tier_id?: number;
    duration_minutes?: number;
  }) => {
    const q = new URLSearchParams({
      date: params.date,
      ski_count: String(params.ski_count),
    });
    if (params.tier_id) q.set('tier_id', String(params.tier_id));
    if (params.duration_minutes) q.set('duration_minutes', String(params.duration_minutes));
    return request<{
      date: string;
      blackout: boolean;
      cutoff_blocked: boolean;
      earliest_bookable_date: string;
      slots: Array<{ start_time: string; end_time: string; available_skis: number }>;
      note?: string;
    }>(`/api/availability?${q}`);
  },
  validateGiftCard: (code: string) =>
    request<{
      valid: boolean;
      code?: string;
      remaining_balance_nzd?: number;
      reason?: string;
    }>(`/api/gift-cards/validate?code=${encodeURIComponent(code)}`),
  createBooking: (body: unknown) =>
    request<{ booking: Record<string, unknown> }>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  lookupBooking: (reference: string, email: string) =>
    request<{ booking: Record<string, unknown> }>(
      `/api/bookings/${encodeURIComponent(reference)}?email=${encodeURIComponent(email)}`,
    ),
  createGiftCard: (body: unknown) =>
    request<{ gift_card: Record<string, unknown> }>('/api/gift-cards', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createEnquiry: (body: unknown) =>
    request<{ enquiry: Record<string, unknown> }>('/api/enquiries', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  adminLogin: (password: string) =>
    request<{ ok: boolean; token: string }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password }),
    }),
  adminLogout: () =>
    request<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }),
  adminMe: () => request<{ ok: boolean }>('/api/admin/me'),
  adminGet: <T>(path: string) => request<T>(`/api/admin${path}`),
  adminPost: <T>(path: string, body: unknown) =>
    request<T>(`/api/admin${path}`, { method: 'POST', body: JSON.stringify(body) }),
  adminPatch: <T>(path: string, body: unknown) =>
    request<T>(`/api/admin${path}`, { method: 'PATCH', body: JSON.stringify(body) }),
  adminPut: <T>(path: string, body: unknown) =>
    request<T>(`/api/admin${path}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDelete: <T>(path: string) =>
    request<T>(`/api/admin${path}`, { method: 'DELETE' }),
};

export function formatNzd(amount: number): string {
  return new Intl.NumberFormat('en-NZ', {
    style: 'currency',
    currency: 'NZD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
