"use client";
import type { components } from "../api/generated/schema";

import { useRouter, useSearchParams } from "next/navigation";
import { useFilter } from "@/client/shared/state/FilterContext";
import TopRightButton from "@/client/shared/components/TopRightButton";
import { TransitionLink as Link } from "@/client/shared/components/PageTransition";
import { useMobile } from "../shared/hooks/useMobile";
import { getHome } from "./api";
import { useResource } from "../shared/hooks/useResource";
import LoadStatus from "../shared/components/LoadStatus";
import ArticleDialog from "../blog/components/ArticleDialog";
import SelfIntroduction from "./components/SelfIntroduction";
import FriendLinksDialog from "./components/FriendLinksDialog";
import TouhouHeader from "./components/TouhouHeader";
import WorldDial from "./components/WorldDial";

export default function HomePage() {
  const resource = useResource(getHome);
  if (!resource.data) return <LoadStatus {...resource} />;
  return <HomeContent sectionsConfig={resource.data} />;
}

function HomeContent({ sectionsConfig }: { sectionsConfig: components["schemas"]["Home"] }) {
  const headlinePosts = sectionsConfig.recentPosts;
  const { friendLinks } = sectionsConfig.selfIntroduce;
  const { filterOn } = useFilter();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isMobile = useMobile();
  const modalSlug = searchParams.get("post");
  function setPost(slug: string | null) {
    const next = new URLSearchParams(searchParams.toString());
    if (slug) next.set("post", slug);
    else next.delete("post");
    router.replace(`/${next.size ? `?${next}` : ""}`, { scroll: false });
  }
  const openModal = setPost;
  const closeModal = () => setPost(null);

  return (
    <div className="min-h-screen relative overflow-hidden text-white">
      {/* 背景层 1 (原 filterOn=true 时的背景) */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: "linear-gradient(135deg,rgb(151, 139, 123),rgb(79, 97, 125))",
          opacity: filterOn ? 1 : 0,
          zIndex: 0,
        }}
      />
      {/* 背景层 2 (原 filterOn=false 时的背景) */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background: "linear-gradient(135deg,rgb(249, 235, 215),rgb(175, 205, 254))",
          opacity: filterOn ? 0 : 1,
          zIndex: 0,
        }}
      />

      {/* 内容层，确保在背景之上 */}
      <main
        className="relative z-10"
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: isMobile ? "88px" : "26px",
          paddingBottom: isMobile ? "96px" : "36px",
        }}
      >
        {modalSlug === friendLinks.slug
          ? <FriendLinksDialog links={friendLinks} onClose={closeModal} isMobile={isMobile} isDarkMode={filterOn} />
          : modalSlug && <ArticleDialog
            key={modalSlug}
            section={sectionsConfig.selfIntroduce.documentSection}
            slug={modalSlug}
            onClose={closeModal}
            isMobile={isMobile}
            forceTheme={filterOn}
          />}
        <TopRightButton isMobile={isMobile} />

        <SelfIntroduction
          isMobile={isMobile}
          sectionsConfig={sectionsConfig}
          openModal={openModal}
        />

        {/* 中央东方风薄标题 + 六色无缝旋转表盘 */}
        <TouhouHeader />
        <WorldDial
          sections={sectionsConfig.mainSections}
          filterOn={filterOn}
          isMobile={isMobile}
        />

        <div
          style={{
            fontSize: "0.95rem",
            textAlign: "center",
            lineHeight: "1.65",
            backgroundColor: "rgba(10, 14, 22, 0.78)",
            padding: "14px 22px",
            borderRadius: "10px",
            border: "1px solid rgba(255, 255, 255, 0.58)",
            fontWeight: "bold",
            maxWidth: "600px",
            marginTop: "10px",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.32)",
          }}
        >
          {sectionsConfig.subProjects.map((project, idx) => (
            <div key={idx} style={{ color: project.color }}>
              {project.ID ? (
                <Link
                  href={`/project/${project.ID}`}
                  className="inline-block text-current hover:text-gray-100 underline cursor-pointer transition-colors duration-200"
                >
                  - {project.title}：{project.description} -
                </Link>
              ) : (
                <>- {project.title}：{project.description} -</>
              )}
            </div>
          ))}
        </div>

        <div
          style={{
            position: isMobile ? "static" : "fixed",
            bottom: isMobile ? "auto" : "20px",
            right: isMobile ? "auto" : "20px",
            backgroundColor: "rgba(10, 14, 22, 0.78)",
            color: "white",
            padding: "15px 20px",
            borderRadius: "10px",
            border: "1.5px solid rgba(255, 255, 255, 0.78)",
            fontWeight: "bold",
            maxWidth: "300px",
            zIndex: 2,
            wordWrap: "break-word",
            textAlign: "center",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.36)",
          }}
          className="headline-box"
        >
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <h1 style={{ whiteSpace: "pre-line", fontSize: "1.5em" }}>
              系统公告📢
            </h1>
            <h1 style={{ whiteSpace: "pre-line" }}>
              {sectionsConfig.headline.description}
            </h1>
          </div>
          <div
            style={{ textAlign: "center", marginBottom: "20px", fontSize: "1.5em" }}
          >
            <h1>实时更新⌚</h1>
          </div>
          {headlinePosts.map((post, index) => (
            <div key={index} style={{ marginBottom: "10px", textAlign: "left" }}>
              <div style={{ fontSize: "0.85em", opacity: 0.85 }}>
                {(post.updatedAt || post.publishedDate || "").slice(0, 10)}｜{post.section}
              </div>
              <div style={{ fontSize: "1em" }}>
                {post.section === sectionsConfig.selfIntroduce.documentSection ? (
                  <a
                    href={`/?post=${encodeURIComponent(post.slug)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      openModal(post.slug);
                    }}
                    style={{ color: "#fff", textDecoration: "underline" }}
                  >
                    {post.title}
                  </a>
                ) : (
                  <Link
                    href={`/blog/${post.section}?post=${encodeURIComponent(post.slug)}`}
                    style={{ color: "#fff", textDecoration: "underline" }}
                  >
                    {post.title}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
