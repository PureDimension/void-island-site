"use client";
import type { components } from "../api/generated/schema";

import { useEffect, useRef, useState } from "react";
import { listPosts } from "./api";

// The caller keys the feed by section/tag, resetting pagination when either changes.
export function usePostList(section: string, tag: string | null) {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ posts: components["schemas"]["PostSummary"][]; loading: boolean; error: string | null; hasMore: boolean }>({ posts: [], loading: true, error: null, hasMore: true });
  const busy = useRef(true);
  useEffect(() => {
    const controller = new AbortController();
    busy.current = true;
    setState(current => ({ ...current, loading: true, error: null }));
    listPosts({ section, tag: tag || undefined, page }, controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setState(current => {
        const posts = new Map(current.posts.map(post => [post.slug, post]));
        result.items.forEach(post => posts.set(post.slug, post));
        return { posts: [...posts.values()], loading: false, error: null, hasMore: result.hasMore };
      });
      busy.current = false;
    }, error => {
      if (controller.signal.aborted) return;
      setState(current => ({ ...current, loading: false, error: error.message }));
      busy.current = false;
    });
    return () => controller.abort();
  }, [section, tag, page, attempt]);
  return {
    ...state,
    loadMore() {
      if (busy.current || state.error || !state.hasMore) return;
      busy.current = true;
      setPage(value => value + 1);
    },
    retry() { setAttempt(value => value + 1); },
  };
}
