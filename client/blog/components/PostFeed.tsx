import { usePageLoading } from "../../shared/components/PageTransition";
import { useEffect, useRef } from "react";
import { usePostList } from "../hooks";
import BlogPostList from "./BlogPostList";
import LoadStatus from "../../shared/components/LoadStatus";

export default function PostFeed({ section, tag, onTag, onOpen }: { section: string; tag: string | null; onTag: (tag: string | null) => void; onOpen: (slug: string) => void }) {
  const feed = usePostList(section, tag);
  usePageLoading(feed.loading && feed.posts.length === 0);
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (feed.loading || feed.error || !feed.hasMore) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) feed.loadMore();
    }, { rootMargin: "300px" });
    observer.observe(sentinel.current!);
    return () => observer.disconnect();
  }, [feed]);
  return (
    <>
      <BlogPostList posts={feed.posts} selectedTag={tag} setSelectedTag={onTag} setModalSlug={onOpen} postBackground="rgba(0,0,0,0.5)" />
      <div ref={sentinel} className="relative z-10 text-center p-4">
        <LoadStatus {...feed} variant="inline" />
        {!feed.loading && !feed.error && (feed.hasMore
          ? <button onClick={feed.loadMore}>加载更多</button>
          : <p className="text-gray-400">{feed.posts.length ? "—— 到底了 ——" : "暂无文章"}</p>)}
      </div>
    </>
  );
}
