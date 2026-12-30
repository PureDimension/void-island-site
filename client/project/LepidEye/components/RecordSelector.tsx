import type { components } from "@/client/api/generated/schema";
import type { useEditor } from "../hooks/useEditor";
import { useState, useRef } from "react";
import { selectorKinds, filterOptions } from "../model/selectors";
import { EVENT_NATURE_OPTIONS } from "../model/constants";
import { formatDateTimeDisplay } from "../model/dates";
import { statusLabel } from "../model/plans";
import { Pagination, ReadStatus } from "./PanelControls";
import { useRead } from "../hooks/useRead";
import { Options } from "./RecordFields";

export function recordMeta(record: components["schemas"]["RecordSummary"], plan: boolean) {
  return plan ? [`开始：${record.start_date}`, `状态：${statusLabel(record.current_status)}`]
    : [formatDateTimeDisplay(record.start_at), formatDateTimeDisplay(record.end_at)];
}
export default function RecordSelector({ entity, edit, close }: { entity: components["schemas"]["RecordWrite"]["entity"]; edit: ReturnType<typeof useEditor>["edit"]; close: () => void }) {
  const plan = entity === "plan";
  const kinds = selectorKinds(plan);
  const [kind, setKind] = useState("keyword");
  const [filters, setFilters] = useState<{ id: number; kind: string; value: string }[]>([]);
  const [sort, setSort] = useState("nearest");
  const [closed, setClosed] = useState<Record<string, boolean>>(plan ? {} : { "其他": true });
  const [allStates, setAllStates] = useState<Record<string, boolean>>({});
  const nextId = useRef(0);
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ entity, page: String(page), sort });
  for (const f of filters) if (f.value) params.append(f.kind, f.value);
  for (const [major, expanded] of Object.entries(allStates)) if (expanded) params.append("expand", major);
  const query = useRead<components["schemas"]["Picker"]>("picker?" + params);
  const majors = query.data?.majors ?? [];
  const groups = query.data?.groups ?? [];
  function changeFilters(next: typeof filters) { setFilters(next); setPage(1); }
  function add() {
    const first = filterOptions(kind, majors)?.[0];
    changeFilters([...filters, { id: nextId.current++, kind, value: typeof first === "string" ? first : first?.value ?? "" }]);
  }
  return <div className="record-selector">
    <div className="selector-toolbar">
      <div className="selector-add-filter">
        <select value={kind} onChange={e => setKind(e.target.value)}><Options items={kinds} /></select>
        <button className="dialog-btn secondary compact" onClick={add}>新增筛选</button>
      </div>
      {!plan && <label className="dialog-field inline"><span>排序方式</span>
        <select value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
          <option value="nearest">距离现在最近</option><option value="latest">时间最新</option>
          <option value="earliest">时间最早</option><option value="name">名称排序</option>
        </select>
      </label>}
    </div>
    {filters.length > 0 && <div className="selector-filters">{filters.map(f => {
      const items = filterOptions(f.kind, majors);
      const control = { value: f.value, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => changeFilters(filters.map(item => item === f ? { ...item, value: e.target.value } : item)) };
      return <div key={f.id} className="selector-filter-row">
        <span className="selector-filter-label">{kinds.find(k => k.value === f.kind)!.label}</span>
        {items ? <select {...control}><Options items={items} /></select>
          : <input {...control} type={f.kind === "keyword" ? "text" : "date"} placeholder={f.kind === "keyword" ? "输入关键词" : undefined} />}
        <button className="selector-filter-remove" onClick={() => changeFilters(filters.filter(item => item !== f))}>移除</button>
      </div>;
    })}</div>}
    <ReadStatus query={query} />
    {query.data && <div className="selector-list">{groups.some(group => group.count || plan) ? groups.map(({ label, count, records: shown }) => {
      return <section className="selector-group" key={label}>
        <div className="selector-group-head">
          <button className="selector-group-toggle" onClick={() => setClosed({ ...closed, [label]: !closed[label] })}>
            <span>{label}</span><strong>{count}</strong>
          </button>
          {plan && <label className="selector-group-check"><input type="checkbox" checked={!!allStates[label]}
            onChange={e => { setAllStates({ ...allStates, [label]: e.target.checked }); setPage(1); }} />展开非活跃计划</label>}
        </div>
        {!closed[label] && <div className="selector-group-body">{shown.length ? shown.map(r =>
          <button key={r.id} className="selector-record" onClick={() => edit(entity, r.id)}>
            <div className="selector-record-head"><strong>{r.task_name}</strong><span>{r.major_category} · {r.minor_category}</span></div>
            <div className="selector-record-meta">
              {plan && <span>{r.minor_category} · {r.task_name}</span>}
              {recordMeta(r, plan).map((line, i) => <span key={i}>{line}</span>)}
              {!plan && <span>{EVENT_NATURE_OPTIONS.find(o => o.value === r.nature)?.label ?? r.nature}</span>}
            </div>
          </button>) : <div className="selector-group-empty">{count ? "本页没有此分组的记录。" : "当前分组没有对象。"}</div>}</div>}
      </section>;
    }) : <div className="selector-empty">当前筛选条件下没有可编辑对象。</div>}</div>}
    <Pagination page={page} hasMore={query.data?.hasMore} onChange={setPage} />
    <div className="dialog-actions"><button className="dialog-btn secondary" onClick={close}>取消</button></div>
  </div>;
}
