import type { RecordDraft } from "../model/recordDraft";
import type { components } from "@/client/api/generated/schema";
import type { useEditor } from "../hooks/useEditor";
import { useRead } from "../hooks/useRead";
import { ReadStatus } from "./PanelControls";
import { NEW_OPTION } from "../model/constants";
import { useEffect, useState, useMemo } from "react";
import RecordSelector, { recordMeta } from "./RecordSelector";
import EventForm from "./EventForm";
import PlanForm from "./PlanForm";
import PlanNodeEditor from "./PlanNodeEditor";
import { CategoryFields, DetailFields } from "./RecordFields";
import { collectCategoryOptions } from "../model/selectors";
import { createRecordDraft, presetOptions, recordPayload } from "../model/recordDraft";

type Editor = ReturnType<typeof useEditor>;
type Entity = components["schemas"]["RecordWrite"]["entity"];
type Form = components["schemas"]["Editor"];
export default function EditorDialog({ editor }: { editor: Editor }) {
  const { busy, close, edit } = editor;
  const { entity, action, id } = editor.dialog!;
  const kind = entity === "plan" ? "计划" : "事务";
  const picking = action === "pick";
  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function escape(e: KeyboardEvent) { if (e.key === "Escape") close(); }
    window.addEventListener("keydown", escape);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", escape);
    };
  }, [close]);
  return <div className="lepid-eye-dialog-root" role="presentation" onClick={close}>
    <section className="lepid-eye-dialog" role="dialog" aria-modal="true" aria-labelledby="lepid-eye-dialog-title"
      onClick={e => e.stopPropagation()}>
      <div className="dialog-head">
        <div><div className="dialog-eyebrow">Butterfly Eye</div>
          <h3 id="lepid-eye-dialog-title">{(picking ? "选择要编辑的" : action === "edit" ? "编辑" : "新增") + kind}</h3>
        </div>
        <button className="dialog-close" aria-label="关闭弹窗" onClick={close} disabled={busy}>×</button>
      </div>
      {picking ? <RecordSelector entity={entity} edit={edit} close={close} /> : <EditRecord editor={editor} entity={entity} id={id} />}
    </section>
  </div>;
}

function EditRecord({ editor, entity, id }: { editor: Editor; entity: Entity; id?: number }) {
  const query = useRead<Form>("editor?" + new URLSearchParams({ entity, ...(id && { id: String(id) }) }));
  if (!query.data) return <ReadStatus query={query} />;
  return <EditForm {...query.data} entity={entity} editor={editor} />;
}

function EditForm({ editor, entity, record, presets: options, catalog: categories }: Form & { editor: Editor; entity: Entity }) {
  const { busy, close, save } = editor;
  const plan = entity === "plan";
  const kind = plan ? "计划" : "事务";
  const catalog = useMemo(() => collectCategoryOptions(categories), [categories]);
  const [draft, setDraft] = useState(() => createRecordDraft(entity, record, catalog, options));
  const [error, setError] = useState("");
  const update = (patch: Partial<RecordDraft>) => setDraft(current => ({ ...current, ...patch }));
  const fields = { draft, update };
  const major = draft?.majorSelect, minor = draft?.minorSelect;
  const presets = useMemo(() => !plan && major && minor ? presetOptions(options, major, minor) : [],
    [plan, major, minor, options]);
  const selectedTask = draft?.taskNameSelect;
  useEffect(() => {
    if (selectedTask == null || selectedTask === NEW_OPTION || presets.some(p => p.taskName === selectedTask)) return;
    setDraft(current => ({ ...current, taskNameSelect: NEW_OPTION, taskNameInput: "" }));
  }, [selectedTask, presets]);

  function submit() {
    try {
      const payload = recordPayload(entity, draft);
      setError("");
      save(payload);
    } catch (e) { setError((e as Error).message); }
  }
  return <>
      <div className="dialog-form">
        {record && <details className="dialog-summary"><summary>当前编辑对象</summary>
          <div className="dialog-summary-grid"><span>{record.task_name}</span><span>{record.major_category} · {record.minor_category}</span>
            {recordMeta(record, plan).map((line, i) => <span key={i}>{line}</span>)}
          </div>
        </details>}
        <CategoryFields {...fields} kind={kind} catalog={catalog} />
        {plan ? <PlanForm {...fields} /> : <EventForm {...fields} presets={presets} />}
        <DetailFields {...fields} />
        {plan && <PlanNodeEditor {...fields} />}
      </div>
      {error && <div className="dialog-error">{error}</div>}
      <div className="dialog-actions">
        {record && <button className="dialog-btn danger" disabled={busy} onClick={() => {
          if (window.confirm(`确定删除这个${kind}吗？`)) save({}, true);
        }}>删除</button>}
        <button className="dialog-btn secondary" disabled={busy} onClick={close}>取消</button>
        <button className="dialog-btn primary" disabled={busy} onClick={submit}>{busy ? "提交中…" : record ? "保存修改" : "确认新增"}</button>
      </div>
  </>;
}
