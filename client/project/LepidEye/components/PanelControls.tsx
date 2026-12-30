import CategorySelect from "./CategorySelect";

const all = "全部大类";
export function CategoryFilter({ category, categories = [], onChange }: { category: string; categories?: string[]; onChange: (value: string) => void }) {
  return <div className="category-filter"><span>大类</span><CategorySelect value={category || all}
    options={[all, ...categories]} onChange={value => onChange(value === all ? "" : value)} /></div>;
}

export function ReadStatus({ query }: { query: { error?: string; data?: unknown; retry: () => void } }) {
  if (query.error) return <div role="alert">{query.error} <button className="scale-btn" onClick={query.retry}>重试</button></div>;
  return !query.data && <p role="status">正在加载…</p>;
}

export function Pagination({ page, hasMore, onChange }: { page: number; hasMore?: boolean; onChange: (page: number) => void }) {
  if (page === 1 && !hasMore) return null;
  return <div className="panel-controls">
    <button className="scale-btn" disabled={page === 1} onClick={() => onChange(page - 1)}>上一页</button>
    <span>第 {page} 页</span>
    <button className="scale-btn" disabled={!hasMore} onClick={() => onChange(page + 1)}>下一页</button>
  </div>;
}
export function ScaleSwitch<T extends string | number>({ label, options, value, onChange }: { label: string; options: { label: string; value: T }[]; value: T; onChange: (value: T) => void }) {
  return <div className="scale-switch" role="tablist" aria-label={label}>
    {options.map(o => <button key={o.value} className={o.value === value ? "scale-btn active" : "scale-btn"}
      onClick={() => onChange(o.value)}>{o.label}</button>)}
  </div>;
}
