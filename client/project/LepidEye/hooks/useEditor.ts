import type { components } from "@/client/api/generated/schema";
import { useCallback, useState } from "react";
import { writeRecord } from "../api";

type Entity = components["schemas"]["RecordWrite"]["entity"];
type Dialog = { entity: Entity; action: "create" | "edit" | "pick"; id?: number };

export function useEditor(onSaved: (entity: Entity) => void) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [busy, setBusy] = useState(false);

  function open(entity: Entity, action: Dialog["action"], id?: number) { setDialog({ entity, action, id }); }
  function edit(entity: Entity, id: number) { open(entity, "edit", id); }
  const close = useCallback(() => { if (!busy) setDialog(null); }, [busy]);

  async function save(payload: components["schemas"]["RecordPayload"], remove = false) {
    if (busy) return;
    const { entity, id } = dialog!;
    const editing = id != null;
    setBusy(true);
    try {
      const action = editing ? (remove ? "delete" : "update") : "create";
      await writeRecord({ entity, action, id, ...(!remove && { payload }) });
      setDialog(null);
      onSaved(entity);
    } catch (error) {
      window.alert((error as Error).message || "操作失败");
    } finally {
      setBusy(false);
    }
  }
  return { dialog, open, edit, close, save, busy };
}
