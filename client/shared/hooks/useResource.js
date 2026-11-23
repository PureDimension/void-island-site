"use client";
import { useEffect, useState } from "react";

export function useResource(load) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    const controller = new AbortController();
    setState({ data: null, error: null, loading: true });
    load(controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ data, error: null, loading: false }); },
      error => { if (!controller.signal.aborted) setState({ data: null, error: error.message, loading: false }); },
    );
    return () => controller.abort();
  }, [load, attempt]);
  return { ...state, retry: () => setAttempt(value => value + 1) };
}
