"use client";
import type { components } from "@/client/api/generated/schema";


import { useState, useEffect } from "react";
import { lepidEyeSession } from "@/client/api/session";
import ReturnMenus from "@/client/shared/components/ReturnMenus";
import { useTheme } from "@/client/shared/state/theme";
import { useResource } from "@/client/shared/hooks/useResource";
import LoadStatus from "@/client/shared/components/LoadStatus";
import { getOverview } from "./api";
import { useEditor } from "./hooks/useEditor";
import { useHoverCard } from "./hooks/useHoverCard";
import { getBeijingNow, startOfLocalDay } from "./model/dates";
import { timelineDayWidth, timelineRowHeight } from "./model/constants";
import ButterflyBackground from "./components/ButterflyBackground";
import SceneBackground from "./components/SceneBackground";
import IntroductionPanel from "./components/IntroductionPanel";
import TimelinePanel from "./components/TimelinePanel";
import PlanPanel from "./components/PlanPanel";
import StatisticsPanel from "./components/StatisticsPanel";
import HoverCard from "./components/HoverCard";
import EditorDialog from "./components/EditorDialog";
import "./styles/index.css";

export default function LepidEyePage() {
  const resource = useResource(getOverview);
  const { retry: refreshSession } = resource;
  useEffect(() => lepidEyeSession.onChange(refreshSession), [refreshSession]);
  if (!resource.data) return <LoadStatus {...resource} />;
  return <LepidEyeContent {...resource.data} refreshSession={refreshSession} />;
}

function LepidEyeContent({ description, accessLevel, permissionMatrix, viewerName, refreshSession }: components["schemas"]["Overview"] & { refreshSession: () => void }) {
  const { isDarkMode } = useTheme();
  const [now, setNow] = useState(getBeijingNow);
  useEffect(() => {
    const timer = setInterval(() => setNow(getBeijingNow()), 60000);
    return () => clearInterval(timer);
  }, []);
  const today = +startOfLocalDay(now);
  const hour = now.getHours();
  const creator = accessLevel === "creator";
  const [revisions, setRevisions] = useState({ event: 0, plan: 0 });
  const hover = useHoverCard();
  const editor = useEditor(entity => {
    hover.dismiss();
    setRevisions(previous => ({ ...previous, [entity]: previous[entity] + 1 }));
  });
  const panel = { today, show: hover.show, leave: hover.leave };
  const introLines = description.replace(/^# .*\n+/u, "").split(/\n+/u).map(s => s.replace(/^[-*]\s*/u, "").trim()).filter(Boolean).slice(0, 2);
  return <main className={`lepid-eye-shell ${isDarkMode ? "dark" : "light"}`}
    style={{ "--timeline-row-height": timelineRowHeight + "px", "--timeline-day-width": timelineDayWidth + "px" }}>
    <ButterflyBackground /><ReturnMenus /><SceneBackground isDarkMode={isDarkMode} />
    <div className="page-body"><section className="grid-layout">
      <IntroductionPanel {...{ introLines, accessLevel, viewerName }} isCreator={creator} openDialog={editor.open}
        isSubmitting={editor.busy} permissionMatrix={permissionMatrix} onSessionChanged={refreshSession} />
      <TimelinePanel {...panel} hour={hour} revision={revisions.event} />
      <PlanPanel {...panel} revision={revisions.plan} />
      <div className="bottom-row">
        <StatisticsPanel now={now} revision={revisions.event + revisions.plan} />
        <article className="panel ai-panel"><div className="panel-head"><h2>AI 分析</h2></div><div className="ai-placeholder">暂未上线</div></article>
      </div>
    </section></div>
    {hover.card && <HoverCard hover={hover} edit={creator ? editor.edit : null} />}
    {creator && editor.dialog && <EditorDialog key={`${editor.dialog.entity}-${editor.dialog.action}-${editor.dialog.id ?? ""}`}
      editor={editor} />}
  </main>;
}
