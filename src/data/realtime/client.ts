import type { RealtimeSnapshot } from './types';

/** Set in .env as EXPO_PUBLIC_PROXY_URL, e.g. https://calcat-rt.<you>.workers.dev */
export const PROXY_URL = process.env.EXPO_PUBLIC_PROXY_URL ?? '';

export function realtimeEnabled(): boolean {
  return PROXY_URL.length > 0;
}

/** Fetch the latest realtime snapshot. Returns null when the proxy isn't configured. */
export async function fetchRealtime(signal?: AbortSignal): Promise<RealtimeSnapshot | null> {
  if (!realtimeEnabled()) return null;
  const res = await fetch(`${PROXY_URL.replace(/\/$/, '')}/realtime`, { signal });
  if (!res.ok) throw new Error(`Realtime proxy returned ${res.status}`);
  return (await res.json()) as RealtimeSnapshot;
}
