import { useCallback } from "react";
import MarkdownContent from "@/client/shared/components/MarkdownContent";
import ContentDialog from "@/client/shared/components/ContentDialog";
import LoadStatus from "@/client/shared/components/LoadStatus";
import { useResource } from "@/client/shared/hooks/useResource";
import { getManual, type ManualId } from "../api";

const manuals = { user: "📘 用户手册", creator: "🛠️ 创作者手册" };

export function ManualLinks({ open, isDarkMode, guest = false }: {
  open: (manual: ManualId) => void; isDarkMode: boolean; guest?: boolean;
}) {
  return <div className={`flex gap-3 mb-4 mt-3 ${guest ? "w-full" : ""}`}>
    {(Object.keys(manuals) as ManualId[]).map(id => <button key={id} type="button" onClick={() => open(id)}
      className={`flex-1 p-3 rounded-2xl cursor-pointer transition-all border shadow-lg hover:scale-[1.03] active:scale-95 text-center ${
        isDarkMode ? "bg-slate-800/60 border-slate-700 hover:bg-slate-700/70"
          : "bg-white/50 border-white/60 hover:bg-white/80 backdrop-blur-md"
      }`}>
      <span className={`text-[12px] font-bold tracking-wide ${guest ? "whitespace-nowrap" : ""}`}>{manuals[id]}</span>
    </button>)}
  </div>;
}

export function ManualDialog({ id, onClose, isMobile, isDarkMode }: {
  id: ManualId; onClose: () => void; isMobile: boolean; isDarkMode: boolean;
}) {
  const load = useCallback((signal: AbortSignal) => getManual(id, signal), [id]);
  const resource = useResource(load);
  return <ContentDialog title={resource.data?.title ?? manuals[id]} closeLabel="关闭手册" {...{ onClose, isMobile, isDarkMode }}>
    {resource.data ? <MarkdownContent content={resource.data.content} isDarkMode={isDarkMode} />
      : <LoadStatus {...resource} variant="inline" />}
  </ContentDialog>;
}
