import { useEffect, useState } from 'react';
import { pacificNow } from '../utils/time';

/** Current Pacific date + seconds, re-rendering every `intervalMs` (default 15 s). */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => pacificNow());
  useEffect(() => {
    const id = setInterval(() => setNow(pacificNow()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
