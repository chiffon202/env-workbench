import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Debounces rapid slider changes (default 200ms) while also exposing an immediate
 * flush function for pointer/touch release so iPadOS Safari stays responsive.
 */
export function useDebouncedValue<T>(value: T, delayMs = 200): [T, (next?: T) => void] {
  const [debounced, setDebounced] = useState<T>(value);
  const timerRef = useRef<number | null>(null);
  const latestRef = useRef<T>(value);
  latestRef.current = value;

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setDebounced(latestRef.current);
    }, delayMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [value, delayMs]);

  const flush = useCallback((override?: T) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setDebounced(override !== undefined ? override : latestRef.current);
  }, []);

  return [debounced, flush];
}
