"use client";
import { useCallback } from "react";
import BlogModal from "@/client/shared/components/BlogModal";
import { getPost } from "../api";
import { useResource } from "../../shared/hooks/useResource";
import LoadStatus from "../../shared/components/LoadStatus";
import styles from "../../shared/components/LoadingReveal.module.css";

export default function ArticleDialog({ section, slug, onClose, ...appearance }: { section: string; slug: string; onClose: () => void } & Pick<React.ComponentProps<typeof BlogModal>, "isMobile" | "forceTheme">) {
  const load = useCallback((signal: AbortSignal) => getPost(section, slug, signal), [section, slug]);
  const resource = useResource(load);
  if (resource.loading) return (
    <div className={`${styles.reveal} fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 rounded bg-black/75 px-4 py-2 text-white`}>
      <span role="status">正在读取文章…</span>
      <button onClick={onClose} aria-label="取消读取文章">取消</button>
    </div>
  );
  if (!resource.data) return (
    <div role="dialog" aria-modal="true" aria-label="文章" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="rounded bg-white text-black p-6">
        <button onClick={onClose} className="float-right" aria-label="关闭文章">×</button>
        <LoadStatus {...resource} variant="inline" />
      </div>
    </div>
  );
  const post = resource.data;
  return <BlogModal {...post} {...post.encryption} {...appearance} onClose={onClose} />;
}
