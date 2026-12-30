"use client";
import { useMobile } from "../shared/hooks/useMobile";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "@/client/shared/state/theme";
import ReturnMenus from "@/client/shared/components/ReturnMenus";
import { getSections } from "./api";
import { useResource } from "../shared/hooks/useResource";
import LoadStatus from "../shared/components/LoadStatus";
import ArticleDialog from "./components/ArticleDialog";
import KeywordIndex from "./components/KeywordIndex";
import SectionDescription from "./components/SectionDescription";
import PostFeed from "./components/PostFeed";

export default function BlogPage() {
  const { section } = useParams<{ section: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedTag = searchParams.get("tag");
  const modalSlug = searchParams.get("post");
  const resource = useResource(getSections);
  const isMobile = useMobile();
  const { isDarkMode } = useTheme();

  function setQuery(name: string, value: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (value) next.set(name, value);
    else next.delete(name);
    router.replace(`/blog/${encodeURIComponent(section)}${next.size ? `?${next}` : ""}`, { scroll: false });
  }

  if (!resource.data) return <LoadStatus {...resource} />;
  const category = resource.data.find(item => item.title === section);
  if (!category) return <main className="p-6"><ReturnMenus /><p>栏目不存在。</p></main>;
  const colors = category.themeColors;
  return (
    <main className="p-6 relative min-h-screen text-white" style={{
      paddingBottom: isMobile ? "100px" : "0px",
      backgroundImage: `repeating-linear-gradient(160deg, ${colors.bg1}, ${colors.bg1} 60px, ${colors.bg2} 60px, ${colors.bg2} 120px)`,
    }}>
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundColor: "#0a0a0a", opacity: isDarkMode ? 1 : 0, transition: "opacity 0.5s ease", zIndex: 0 }} />
      {modalSlug && <ArticleDialog key={`${section}/${modalSlug}`} section={section} slug={modalSlug} isMobile={isMobile} onClose={() => setQuery("post", null)} />}
      <ReturnMenus />
      <KeywordIndex allTags={category.tags} selectedTag={selectedTag} setSelectedTag={tag => setQuery("tag", tag)} />
      {isMobile && <SectionDescription titleOff={category.titleOff} description={category.description} mobile />}
      <PostFeed key={`${section}:${selectedTag || ""}`} section={section} tag={selectedTag} onTag={tag => setQuery("tag", tag)} onOpen={slug => setQuery("post", slug)} />
      {!isMobile && <SectionDescription titleOff={category.titleOff} description={category.description} mobile={false} />}
    </main>
  );
}
