import { useEffect, useState } from "react";
import { readPanel } from "../api";

export function useRead<T>(query: string, refresh?: number, revision?: number) {
  const [state, setState] = useState<{ query?: string; data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const request = new AbortController();
    readPanel<T>(query, request.signal).then(data => {
      if (!request.signal.aborted) setState({ query, data });
    }).catch(error => {
      if (!request.signal.aborted) setState(current => ({
        query, data: current.query === query ? current.data : undefined, error: error.message,
      }));
    });
    return () => request.abort();
  }, [query, refresh, revision, attempt]);
  return { ...(state.query === query && state), retry: () => setAttempt(n => n + 1) };
}
