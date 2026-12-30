"use client";
import { useCallback, useEffect, useState } from "react";

const pending = { data: null, error: null, loading: true };

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ data: T | null; error: string | null; loading: boolean }>(pending);
  useEffect(() => {
    const controller = new AbortController();
    setState(pending);
    load(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ data, error: null, loading: false }); },
      error => { if (!controller.signal.aborted) setState({ data: null, error: error.message, loading: false }); },
    );
    return () => controller.abort();
  }, [load, attempt]);
  const retry = useCallback(() => {
    setState(pending);
    setAttempt(value => value + 1);
  }, []);
  return { ...state, retry };
}
