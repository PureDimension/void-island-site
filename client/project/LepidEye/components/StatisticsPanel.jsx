import { statsRangeOptions } from "../model/constants";
import PieDonutCard from "./PieDonutCard";
export default function StatisticsPanel({
  statsRangeDays,
  setStatsRangeDays,
  statsData,
  isDarkMode
}) {
  return <article className="panel stats-panel">
              <div className="panel-head">
                <h2>统计</h2>
                <div className="scale-switch" role="tablist" aria-label="统计周期">
                  {statsRangeOptions.map(option => <button key={option.value} type="button" className={`scale-btn ${statsRangeDays === option.value ? "active" : ""}`} onClick={() => setStatsRangeDays(option.value)}>
                      {option.label}
                    </button>)}
                </div>
              </div>

              <div className="stats-content">
                <div className="pie-block">
                  <PieDonutCard segments={statsData.pieSegments} isDarkMode={isDarkMode} />
                  <div className="pie-list">
                    {statsData.pieSegments.map(segment => <div key={segment.label} className="pie-item">
                        <span className="pie-dot" style={{
              background: segment.color
            }} />
                        <span>{segment.label}</span>
                        <strong>{segment.value}%</strong>
                      </div>)}
                  </div>
                </div>

                <div className="stat-list">
                  <div className="stat-card">
                    <span>新开启计划数</span>
                    <strong>{statsData.planStats.started}</strong>
                  </div>
                  <div className="stat-card">
                    <span>已完成计划数</span>
                    <strong>{statsData.planStats.completed}</strong>
                  </div>
                  <div className="stat-card">
                    <span>剩余计划数</span>
                    <strong>{statsData.planStats.remaining}</strong>
                  </div>
                </div>
              </div>
            </article>;
}
