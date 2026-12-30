import type { DraftFields } from "../model/recordDraft";
import type { collectCategoryOptions } from "../model/selectors";
import { NEW_OPTION, PERMISSION_LEVEL_OPTIONS } from "../model/constants";
import { categoryDraft } from "../model/categoryDraft";

type Option = string | { value: string; label: string };
export function Options({ items }: { items: Option[] }) {
  return items.map(item => {
    const { value, label } = typeof item === "string" ? { value: item, label: item } : item;
    return <option key={value} value={value}>{label}</option>;
  });
}

type FieldProps<T extends object> = {
  label: string;
  name: keyof T;
  draft: T;
  update: (patch: Partial<T>) => void;
  onValue?: (value: string) => void;
  options?: Option[];
  wide?: boolean;
  rows?: number;
  type?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
};
export function Field<T extends object>({ label, name, draft, update, onValue, options, wide, rows, type = "text", ...attrs }: FieldProps<T>) {
  const control = { ...attrs, value: draft[name] as string | undefined, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const value = e.target.value;
    if (onValue) onValue(value);
    else update({ [name]: value } as Partial<T>);
  } };
  return <label className={wide ? "dialog-field wide" : "dialog-field"}>
    <span>{label}</span>
    {options ? <select {...control}><Options items={options} /></select>
      : rows ? <textarea {...control} rows={rows} /> : <input {...control} type={type} />}
  </label>;
}

export function CategoryFields({ kind, catalog, draft, update }: DraftFields & { kind: string; catalog: ReturnType<typeof collectCategoryOptions> }) {
  const isEvent = kind === "事务";
  const resetTask = isEvent ? { taskNameSelect: NEW_OPTION, taskNameInput: "" } : {};
  const props = { draft, update };
  return <>
    <Field {...props} label={kind + "大类"} name="majorSelect"
      options={[...catalog.majors, { value: NEW_OPTION, label: "新增大类" }]}
      onValue={major => update({ ...categoryDraft(catalog, major === NEW_OPTION ? "" : major), ...resetTask })} />
    {draft.majorSelect === NEW_OPTION && <Field {...props} name="majorInput" label="新大类名称"
      placeholder={isEvent ? "例如：创作 / 研究 / 旅行" : "例如：学习 / 工作 / 个人项目"} />}
    <Field {...props} label={kind + "小类"} name="minorSelect"
      options={[...(catalog.minorMap.get(draft.majorSelect) ?? []), { value: NEW_OPTION, label: "新增小类" }]}
      onValue={minorSelect => update({ minorSelect, minorInput: "", ...resetTask })} />
    {draft.minorSelect === NEW_OPTION && <Field {...props} name="minorInput" label="新小类名称"
      placeholder={isEvent ? "例如：蝶眼系统 / 例会 / 复盘" : "例如：网站升级 / 论文整理 / 发版"} />}
  </>;
}

export function DetailFields({ draft, update }: DraftFields) {
  return <>
    <Field draft={draft} update={update} name="permissionLevel" label="权限等级" options={PERMISSION_LEVEL_OPTIONS} />
    <label className="dialog-field color-field">
      <span>渲染颜色</span>
      <div className="dialog-color-control">
        <input type="color" value={draft.color} onChange={e => update({ color: e.target.value })} />
        <strong>{draft.color.toUpperCase()}</strong>
      </div>
    </label>
    <Field draft={draft} update={update} name="note" label="备注" wide rows={4} placeholder="鼠标悬浮时展示的说明信息" />
  </>;
}
