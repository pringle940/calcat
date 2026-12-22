import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { fetchRealtime, realtimeEnabled } from '../data/realtime/client';
import { indexUpdates } from '../data/realtime/merge';
import type { RealtimeSnapshot } from '../data/realtime/types';

const POLL_MS = 30_000;

/**
 * Polls the realtime proxy every 30 s while the app is in the foreground.
 * Returns trip updates indexed by trip id (empty when realtime isn't configured).
 */
export function useRealtime() {
  const [snapshot, setSnapshot] = useState<RealtimeSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!realtimeEnabled()) return;
    let controller: AbortController | null = null;

    const tick = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        setSnapshot(await fetchRealtime(controller.signal));
        setError(null);
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message);
      }
    };
    const start = () => {
      if (timer.current) return;
      tick();
      timer.current = setInterval(tick, POLL_MS);
    };
    const stop = () => {
      if (timer.current) clearInterval(timer.current);
      timer.current = null;
      controller?.abort();
    };

    start();
    const sub = AppState.addEventListener('change', (s) => (s === 'active' ? start() : stop()));
    return () => {
      sub.remove();
      stop();
    };
  }, []);

  const updates = useMemo(() => indexUpdates(snapshot), [snapshot]);
  return { enabled: realtimeEnabled(), snapshot, updates, error };
}
