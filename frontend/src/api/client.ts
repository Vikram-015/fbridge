import { DemoApiError, dispatchLocalRequest } from '../services/localStore.ts';

export const ApiError = DemoApiError;

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
    body?: unknown;
    token?: string | null;
  } = {}
): Promise<T> {
  return dispatchLocalRequest<T>(path, options);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatCurrencyInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
