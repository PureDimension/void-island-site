import { createSelectorFilter } from "../model/selectors";
import { PLAN_STATUS_OPTIONS, EVENT_NATURE_OPTIONS, EVENT_REPEAT_OPTIONS, PERMISSION_LEVEL_OPTIONS } from "../model/constants";
import { formatDateTimeDisplay } from "../model/dates";
import { statusLabel } from "../model/plans";
export default function RecordSelector({
  selectorAddKind,
  setSelectorAddKind,
  selectorKindOptions,
  setSelectorFilters,
  currentSelectorEntity,
  planCategoryCatalog,
  eventCategoryCatalog,
  selectorSort,
  setSelectorSort,
  selectorFilters,
  selectorGroups,
  selectorShowInactiveGroups,
  setSelectorOpenGroups,
  setSelectorShowInactiveGroups,
  selectorOpenGroups,
  openEditorFromRecord
}) {
  return <div className="record-selector">
                <div className="selector-toolbar">
                  <div className="selector-add-filter">
                    <select value={selectorAddKind} onChange={event => setSelectorAddKind(event.target.value)}>
                      {selectorKindOptions.map(option => <option key={option.value} value={option.value}>
                          {option.label}
                        </option>)}
                    </select>
                    <button type="button" className="dialog-btn secondary compact" onClick={() => setSelectorFilters(current => [...current, createSelectorFilter(currentSelectorEntity, selectorAddKind, currentSelectorEntity === "plan" ? planCategoryCatalog.majors : eventCategoryCatalog.majors)])}>
                      新增筛选
                    </button>
                  </div>

                  {currentSelectorEntity === "event" ? <label className="dialog-field inline">
                      <span>排序方式</span>
                      <select value={selectorSort} onChange={event => setSelectorSort(event.target.value)}>
                        <option value="nearest">距离现在最近</option>
                        <option value="latest">时间最新</option>
                        <option value="earliest">时间最早</option>
                        <option value="name">名称排序</option>
                      </select>
                    </label> : null}
                </div>

                {selectorFilters.length ? <div className="selector-filters">
                    {selectorFilters.map(filter => <div key={filter.id} className="selector-filter-row">
                        <span className="selector-filter-label">
                          {selectorKindOptions.find(option => option.value === filter.kind)?.label ?? filter.kind}
                        </span>

                        <FilterValue filter={filter} majors={currentSelectorEntity === "plan" ? planCategoryCatalog.majors : eventCategoryCatalog.majors} onChange={value => setSelectorFilters(current => current.map(item => item.id === filter.id ? {
          ...item,
          value
        } : item))} />

                        <button type="button" className="selector-filter-remove" onClick={() => setSelectorFilters(current => current.filter(item => item.id !== filter.id))}>
                          移除
                        </button>
                      </div>)}
                  </div> : null}

                <div className="selector-list">
                  {selectorGroups.some(group => group.items.length) ? selectorGroups.map(group => {
        const visibleItems = currentSelectorEntity === "plan" && !(selectorShowInactiveGroups[group.label] ?? false) ? group.items.filter(record => record.currentStatus === "primary" || record.currentStatus === "active") : group.items;
        return <section key={`${currentSelectorEntity}-${group.label}`} className="selector-group">
                          <div className="selector-group-head">
                            <button type="button" className="selector-group-toggle" onClick={() => setSelectorOpenGroups(current => ({
              ...current,
              [group.label]: !(current[group.label] ?? true)
            }))}>
                              <span>{group.label}</span>
                              <strong>{visibleItems.length}</strong>
                            </button>
                            {currentSelectorEntity === "plan" ? <label className="selector-group-check">
                                <input type="checkbox" checked={selectorShowInactiveGroups[group.label] ?? false} onChange={event => setSelectorShowInactiveGroups(current => ({
                ...current,
                [group.label]: event.target.checked
              }))} />
                                <span>展开非活跃计划</span>
                              </label> : null}
                          </div>
                          {(selectorOpenGroups[group.label] ?? true) && <div className="selector-group-body">
                              {visibleItems.length ? visibleItems.map(record => <button key={`${currentSelectorEntity}-${record.id}`} type="button" className="selector-record" onClick={() => openEditorFromRecord(currentSelectorEntity, record.id)}>
                                  <div className="selector-record-head">
                                    <strong>{record.task_name}</strong>
                                    <span>{record.major_category} · {record.minor_category}</span>
                                  </div>
                                  <div className="selector-record-meta">
                                    {currentSelectorEntity === "event" ? <>
                                        <span>{formatDateTimeDisplay(record.start_at)}</span>
                                        <span>{formatDateTimeDisplay(record.end_at)}</span>
                                        <span>{EVENT_NATURE_OPTIONS.find(option => option.value === record.nature)?.label ?? record.nature}</span>
                                      </> : <>
                                        <span>{record.minor_category} · {record.task_name}</span>
                                        <span>开始：{record.start_date}</span>
                                        <span>状态：{statusLabel(record.currentStatus)}</span>
                                      </>}
                                  </div>
                                </button>) : <div className="selector-group-empty">当前分组没有对象。</div>}
                            </div>}
                        </section>;
      }) : <div className="selector-empty">当前筛选条件下没有可编辑对象。</div>}
                </div>
              </div>;
}
function FilterValue({
  filter,
  majors,
  onChange
}) {
  const options = {
    major: majors.map(value => ({
      value,
      label: value
    })),
    status: PLAN_STATUS_OPTIONS,
    nature: EVENT_NATURE_OPTIONS,
    repeat: EVENT_REPEAT_OPTIONS,
    permission: PERMISSION_LEVEL_OPTIONS
  }[filter.kind];
  if (options) return <select value={filter.value} onChange={event => onChange(event.target.value)}>
    {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select>;
  return <input type={filter.kind === "keyword" ? "text" : "date"} value={filter.value} placeholder={filter.kind === "keyword" ? "输入关键词" : undefined} onChange={event => onChange(event.target.value)} />;
}
