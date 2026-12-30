import type { components } from "@/client/api/generated/schema";
import { useState, useMemo } from "react";
import { statsRangeOptions } from "../model/constants";
import { buildPieSegmentStyle } from "../model/colors";
import { useRead } from "../hooks/useRead";
import { ScaleSwitch, ReadStatus } from "./PanelControls";
import PieDonutCard from "./PieDonutCard";

const measures = { started: "新开启计划数", completed: "已完成计划数", remaining: "剩余计划数" };
export default function StatisticsPanel({ now, revision }: { now: Date; revision: number }) {
  const [range, setRange] = useState(7);
  const query = useRead<components["schemas"]["Statistics"]>("statistics?days=" + range, +now, revision);
  const pieSegments = useMemo(() => query.data?.pieSegments.map(segment => ({ ...segment,
    ...(segment.color ? buildPieSegmentStyle(segment.color) : { color: "rgba(255,255,255,0.24)",
      topStart: "#8c939d", topEnd: "#5f6670", sideStart: "#666c76", sideEnd: "#353b45" }),
  })), [query.data]);
  return <article className="panel stats-panel">
    <div className="panel-head"><h2>统计</h2><ScaleSwitch label="统计周期" value={range} options={statsRangeOptions} onChange={setRange} /></div>
    <ReadStatus query={query} />
    {query.data && <div className="stats-content">
      <div className="pie-block">
        <PieDonutCard segments={pieSegments!} />
        <div className="pie-list">{pieSegments!.map(s => <div key={s.label} className="pie-item">
          <span className="pie-dot" style={{ background: s.color }} /><span>{s.label}</span><strong>{s.value}%</strong>
        </div>)}</div>
      </div>
      <div className="stat-list">{Object.entries(measures).map(([key, label]) => <div key={key} className="stat-card">
        <span>{label}</span><strong>{query.data!.planStats[key as keyof typeof measures]}</strong>
      </div>)}</div>
    </div>}
  </article>;
}
