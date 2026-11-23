import { useRecordSelector } from "./useRecordSelector";
import { writeRecord } from "../api";
import { formatDateTimeField, formatDateField, getDurationMinutes, parseLocalDateTime, buildEndAtFromDuration } from "../model/dates";
import { NEW_OPTION, PLAN_STATUS_OPTIONS } from "../model/constants";
import { createPlanNodeDraft, buildRecentEventTaskPresets, normalizePlanNodeDrafts, getLatestPlanNode, isPlanTerminalStatus } from "../model/plans";
import { rgbStringToHex, hexToRgbString } from "../model/colors";
import { useCallback, useEffect, useMemo, useState } from "react";
export function useEditor({
  eventCategoryCatalog,
  planCategoryCatalog,
  beijingNow,
  editableEvents,
  editablePlans,
  editorKey
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDialog, setActiveDialog] = useState(null);
  const [dialogError, setDialogError] = useState("");
  const {
    selectorSort,
    setSelectorSort,
    selectorAddKind,
    setSelectorAddKind,
    selectorFilters,
    setSelectorFilters,
    selectorOpenGroups,
    setSelectorOpenGroups,
    selectorShowInactiveGroups,
    setSelectorShowInactiveGroups,
    currentSelectorEntity,
    selectorKindOptions,
    selectorGroups
  } = useRecordSelector({
    activeDialog,
    editableEvents,
    editablePlans,
    beijingNow
  });
  const now = new Date();
  const defaultEventStart = formatDateTimeField(new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.max(8, now.getHours()), 0, 0, 0));
  const defaultEventEnd = formatDateTimeField(new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.max(9, now.getHours() + 1), 0, 0, 0));
  const defaultPlanDate = formatDateField(now);
  const [eventDraft, setEventDraft] = useState(() => ({
    majorMode: NEW_OPTION,
    majorSelect: NEW_OPTION,
    majorInput: "",
    minorMode: NEW_OPTION,
    minorSelect: NEW_OPTION,
    minorInput: "",
    taskNameMode: NEW_OPTION,
    taskNameSelect: NEW_OPTION,
    taskNameInput: "",
    startAt: defaultEventStart,
    durationMinutes: String(getDurationMinutes(defaultEventStart, defaultEventEnd)),
    repeatType: "none",
    repeatUntil: "",
    nature: "non_core",
    permissionLevel: "0",
    color: "#badeff",
    note: ""
  }));
  const [planDraft, setPlanDraft] = useState(() => ({
    majorMode: NEW_OPTION,
    majorSelect: NEW_OPTION,
    majorInput: "",
    minorMode: NEW_OPTION,
    minorSelect: NEW_OPTION,
    minorInput: "",
    taskName: "",
    startDate: defaultPlanDate,
    expectedDueDate: "",
    permissionLevel: "0",
    color: "#badeff",
    note: "",
    nodes: [createPlanNodeDraft({
      nodeDate: defaultPlanDate,
      status: "active",
      progressValue: "0"
    })]
  }));
  const closeDialog = useCallback(() => {
    if (isSubmitting) return;
    setActiveDialog(null);
    setDialogError("");
  }, [isSubmitting]);
  useEffect(() => {
    if (!activeDialog || typeof window === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = event => {
      if (event.key === "Escape") {
        closeDialog();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeDialog, closeDialog]);
  function getDraftMajorValue(draft) {
    return draft.majorMode === NEW_OPTION ? draft.majorInput.trim() : draft.majorSelect;
  }
  function getDraftMinorValue(draft) {
    return draft.minorMode === NEW_OPTION ? draft.minorInput.trim() : draft.minorSelect;
  }
  function getDraftTaskNameValue(draft) {
    return draft.taskNameMode === NEW_OPTION ? draft.taskNameInput.trim() : draft.taskNameSelect;
  }
  function buildEventDraft() {
    const defaultMajor = eventCategoryCatalog.majors[0] ?? "";
    const defaultMinor = eventCategoryCatalog.minorMap.get(defaultMajor)?.[0] ?? "";
    const hasDefaultMajor = Boolean(defaultMajor);
    const hasDefaultMinor = Boolean(defaultMinor);
    return {
      majorMode: hasDefaultMajor ? "existing" : NEW_OPTION,
      majorSelect: hasDefaultMajor ? defaultMajor : NEW_OPTION,
      majorInput: "",
      minorMode: hasDefaultMinor ? "existing" : NEW_OPTION,
      minorSelect: hasDefaultMinor ? defaultMinor : NEW_OPTION,
      minorInput: "",
      taskNameMode: NEW_OPTION,
      taskNameSelect: NEW_OPTION,
      taskNameInput: "",
      startAt: defaultEventStart,
      durationMinutes: String(getDurationMinutes(defaultEventStart, defaultEventEnd)),
      repeatType: "none",
      repeatUntil: "",
      nature: "non_core",
      permissionLevel: "0",
      color: "#badeff",
      note: ""
    };
  }
  function buildPlanDraft() {
    const defaultMajor = planCategoryCatalog.majors[0] ?? "";
    const defaultMinor = planCategoryCatalog.minorMap.get(defaultMajor)?.[0] ?? "";
    const hasDefaultMajor = Boolean(defaultMajor);
    const hasDefaultMinor = Boolean(defaultMinor);
    return {
      majorMode: hasDefaultMajor ? "existing" : NEW_OPTION,
      majorSelect: hasDefaultMajor ? defaultMajor : NEW_OPTION,
      majorInput: "",
      minorMode: hasDefaultMinor ? "existing" : NEW_OPTION,
      minorSelect: hasDefaultMinor ? defaultMinor : NEW_OPTION,
      minorInput: "",
      taskName: "",
      startDate: defaultPlanDate,
      expectedDueDate: "",
      permissionLevel: "0",
      color: "#badeff",
      note: "",
      nodes: [createPlanNodeDraft({
        nodeDate: defaultPlanDate,
        status: "active",
        progressValue: "0"
      })]
    };
  }
  function buildEventDraftFromRecord(event) {
    const hasMajor = eventCategoryCatalog.majors.includes(event.major_category);
    const minorOptions = hasMajor ? eventCategoryCatalog.minorMap.get(event.major_category) ?? [] : [];
    const hasMinor = minorOptions.includes(event.minor_category);
    const nowTime = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, beijingNow.hour, 0, 0, 0).getTime();
    const recentTaskPresets = buildRecentEventTaskPresets(editableEvents, event.major_category, event.minor_category, nowTime);
    const hasTaskName = recentTaskPresets.some(preset => preset.taskName === event.task_name);
    return {
      majorMode: hasMajor ? "existing" : NEW_OPTION,
      majorSelect: hasMajor ? event.major_category : NEW_OPTION,
      majorInput: hasMajor ? "" : event.major_category,
      minorMode: hasMinor ? "existing" : NEW_OPTION,
      minorSelect: hasMinor ? event.minor_category : NEW_OPTION,
      minorInput: hasMinor ? "" : event.minor_category,
      taskNameMode: hasTaskName ? "existing" : NEW_OPTION,
      taskNameSelect: hasTaskName ? event.task_name : NEW_OPTION,
      taskNameInput: hasTaskName ? "" : event.task_name,
      startAt: formatDateTimeField(parseLocalDateTime(event.start_at)),
      durationMinutes: String(getDurationMinutes(event.start_at.replace(" ", "T"), event.end_at.replace(" ", "T"))),
      repeatType: event.repeat_type,
      repeatUntil: event.repeat_until ?? "",
      nature: event.nature,
      permissionLevel: String(event.permission_level ?? 0),
      color: rgbStringToHex(event.color),
      note: event.note ?? "",
      id: event.id
    };
  }
  function buildPlanDraftFromRecord(plan) {
    const hasMajor = planCategoryCatalog.majors.includes(plan.major_category);
    const minorOptions = hasMajor ? planCategoryCatalog.minorMap.get(plan.major_category) ?? [] : [];
    const hasMinor = minorOptions.includes(plan.minor_category);
    const normalizedNodes = normalizePlanNodeDrafts(plan.nodes ?? []);
    const initialNodes = normalizedNodes.length ? normalizedNodes : [createPlanNodeDraft({
      nodeDate: plan.start_date,
      status: plan.current_status ?? "active",
      progressValue: String(plan.current_progress ?? 0)
    })];
    return {
      majorMode: hasMajor ? "existing" : NEW_OPTION,
      majorSelect: hasMajor ? plan.major_category : NEW_OPTION,
      majorInput: hasMajor ? "" : plan.major_category,
      minorMode: hasMinor ? "existing" : NEW_OPTION,
      minorSelect: hasMinor ? plan.minor_category : NEW_OPTION,
      minorInput: hasMinor ? "" : plan.minor_category,
      taskName: plan.task_name,
      startDate: plan.start_date,
      expectedDueDate: plan.expected_due_date ?? "",
      permissionLevel: String(plan.permission_level ?? 0),
      color: rgbStringToHex(plan.color),
      note: plan.note ?? "",
      nodes: initialNodes,
      id: plan.id
    };
  }
  function openEditorFromRecord(entity, id) {
    setDialogError("");
    if (entity === "event") {
      const target = editableEvents.find(item => item.id === id);
      if (!target) return;
      setEventDraft(buildEventDraftFromRecord(target));
      setActiveDialog("event-edit");
      return;
    }
    const target = editablePlans.find(item => item.id === id);
    if (!target) return;
    setPlanDraft(buildPlanDraftFromRecord(target));
    setActiveDialog("plan-edit");
  }
  function openDialog(type) {
    setDialogError("");
    if (type === "event-create") {
      setEventDraft(buildEventDraft());
    }
    if (type === "plan-create") {
      setPlanDraft(buildPlanDraft());
    }
    if (type === "event-pick") {
      setSelectorFilters([]);
      setSelectorSort("nearest");
      setSelectorAddKind("keyword");
      setSelectorOpenGroups({
        "近1天内": true,
        "近3天内": true,
        "近7天内": true,
        "近30天内": true,
        "重复性事务": true,
        "其他": false
      });
    }
    if (type === "plan-pick") {
      setSelectorFilters([]);
      setSelectorSort("nearest");
      setSelectorAddKind("keyword");
      setSelectorOpenGroups({});
      setSelectorShowInactiveGroups({});
    }
    setActiveDialog(type);
  }
  function handleEventMajorModeChange(value) {
    if (value === NEW_OPTION) {
      setEventDraft(current => ({
        ...current,
        majorMode: NEW_OPTION,
        majorSelect: NEW_OPTION,
        majorInput: "",
        minorMode: NEW_OPTION,
        minorSelect: NEW_OPTION,
        minorInput: "",
        taskNameMode: NEW_OPTION,
        taskNameSelect: NEW_OPTION,
        taskNameInput: ""
      }));
      return;
    }
    const nextMinor = eventCategoryCatalog.minorMap.get(value)?.[0] ?? "";
    setEventDraft(current => ({
      ...current,
      majorMode: "existing",
      majorSelect: value,
      majorInput: "",
      minorMode: nextMinor ? "existing" : NEW_OPTION,
      minorSelect: nextMinor || NEW_OPTION,
      minorInput: "",
      taskNameMode: NEW_OPTION,
      taskNameSelect: NEW_OPTION,
      taskNameInput: ""
    }));
  }
  function handlePlanMajorModeChange(value) {
    if (value === NEW_OPTION) {
      setPlanDraft(current => ({
        ...current,
        majorMode: NEW_OPTION,
        majorSelect: NEW_OPTION,
        majorInput: "",
        minorMode: NEW_OPTION,
        minorSelect: NEW_OPTION,
        minorInput: ""
      }));
      return;
    }
    const nextMinor = planCategoryCatalog.minorMap.get(value)?.[0] ?? "";
    setPlanDraft(current => ({
      ...current,
      majorMode: "existing",
      majorSelect: value,
      majorInput: "",
      minorMode: nextMinor ? "existing" : NEW_OPTION,
      minorSelect: nextMinor || NEW_OPTION,
      minorInput: ""
    }));
  }
  function applyEventTaskPreset(taskName) {
    const preset = recentEventTaskPresets.find(item => item.taskName === taskName);
    if (!preset) return;
    setEventDraft(current => ({
      ...current,
      taskNameMode: "existing",
      taskNameSelect: taskName,
      taskNameInput: "",
      repeatType: preset.repeatType,
      repeatUntil: preset.repeatType === "none" ? "" : preset.repeatUntil,
      nature: preset.nature,
      permissionLevel: preset.permissionLevel,
      color: preset.color,
      note: preset.note
    }));
  }
  function updatePlanNodeDraft(clientId, patch) {
    setPlanDraft(current => ({
      ...current,
      nodes: current.nodes.map(node => node.clientId === clientId ? {
        ...node,
        ...patch
      } : node)
    }));
  }
  function addPlanNodeDraft() {
    setPlanDraft(current => ({
      ...current,
      nodes: (() => {
        const latestNode = getLatestPlanNode(current.nodes);
        return [...current.nodes, createPlanNodeDraft({
          nodeDate: latestNode?.nodeDate ?? latestNode?.node_date ?? current.startDate ?? defaultPlanDate,
          progressValue: String(latestNode?.progressValue ?? latestNode?.progress_value ?? 0),
          status: isPlanTerminalStatus(latestNode?.status) ? "active" : latestNode?.status ?? "active"
        })];
      })()
    }));
  }
  function syncFirstPlanNodeDate(nextStartDate) {
    setPlanDraft(current => {
      if (!current.nodes.length) {
        return {
          ...current,
          startDate: nextStartDate,
          nodes: [createPlanNodeDraft({
            nodeDate: nextStartDate,
            status: "active",
            progressValue: "0"
          })]
        };
      }
      const sortedNodes = normalizePlanNodeDrafts(current.nodes);
      const firstNodeId = sortedNodes[0]?.clientId;
      return {
        ...current,
        startDate: nextStartDate,
        nodes: current.nodes.map(node => node.clientId === firstNodeId ? {
          ...node,
          nodeDate: nextStartDate
        } : node)
      };
    });
  }
  function removePlanNodeDraft(clientId) {
    setPlanDraft(current => ({
      ...current,
      nodes: current.nodes.filter(node => node.clientId !== clientId)
    }));
  }
  function serializePlanNodes(nodes) {
    return normalizePlanNodeDrafts(nodes).map((node, index) => ({
      title: node.title.trim(),
      node_date: node.nodeDate,
      progress_value: Number(node.progressValue),
      status: node.status,
      note: node.note.trim(),
      sort_order: index
    }));
  }
  function validatePlanNodes(nodes) {
    const normalizedNodes = [...normalizePlanNodeDrafts(nodes)].sort((left, right) => {
      const dateDiff = left.nodeDate.localeCompare(right.nodeDate);
      if (dateDiff !== 0) return dateDiff;
      return left.clientId.localeCompare(right.clientId);
    });
    if (!normalizedNodes.length) {
      return "每个计划至少需要一个节点。";
    }
    if (normalizedNodes[0].nodeDate !== planDraft.startDate) {
      return "第一个节点必须与计划起始日期保持同日。";
    }
    const doneNodes = normalizedNodes.filter(node => node.status === "done");
    if (doneNodes.length > 1) {
      return "计划节点中最多只能存在一个已完成节点。";
    }
    for (const node of normalizedNodes) {
      if (!node.title.trim()) {
        return "每个计划节点都需要填写节点名称。";
      }
      if (!node.nodeDate) {
        return "每个计划节点都需要填写节点日期。";
      }
      const progressValue = Number(node.progressValue);
      if (Number.isNaN(progressValue) || progressValue < 0 || progressValue > 100) {
        return "计划节点的进度值需要是 0 到 100 之间的数字。";
      }
      if (!PLAN_STATUS_OPTIONS.some(option => option.value === node.status)) {
        return "计划节点的状态设置无效。";
      }
    }
    return "";
  }
  async function submitEvent() {
    const majorCategory = getDraftMajorValue(eventDraft);
    const minorCategory = getDraftMinorValue(eventDraft);
    const taskName = getDraftTaskNameValue(eventDraft);
    const endAt = buildEndAtFromDuration(eventDraft.startAt, eventDraft.durationMinutes);
    if (!majorCategory || !minorCategory || !taskName) {
      setDialogError("请先完整填写大类、小类与事务名称。");
      return;
    }
    if (!eventDraft.startAt || !eventDraft.durationMinutes) {
      setDialogError("请填写事务的开始时间与持续时间。");
      return;
    }
    if (!endAt) {
      setDialogError("持续时间需要是大于 0 的分钟数。");
      return;
    }
    if (eventDraft.repeatType !== "none" && !eventDraft.repeatUntil) {
      setDialogError("周期性事务需要填写重复截止日期。");
      return;
    }
    setDialogError("");
    await postEditorAction(eventDraft.id ? "/api/lepid-eye/mutate" : "/api/lepid-eye/add", {
      ...(eventDraft.id ? {
        action: "update",
        id: eventDraft.id
      } : {}),
      entity: "event",
      payload: {
        major_category: majorCategory,
        minor_category: minorCategory,
        task_name: taskName,
        start_at: eventDraft.startAt.replace("T", " ") + ":00",
        end_at: endAt.replace("T", " ") + ":00",
        repeat_type: eventDraft.repeatType,
        repeat_until: eventDraft.repeatType === "none" ? null : eventDraft.repeatUntil,
        nature: eventDraft.nature,
        permission_level: Number(eventDraft.permissionLevel),
        color: hexToRgbString(eventDraft.color),
        note: eventDraft.note.trim()
      }
    });
  }
  async function submitPlan() {
    const majorCategory = getDraftMajorValue(planDraft);
    const minorCategory = getDraftMinorValue(planDraft);
    const taskName = planDraft.taskName.trim();
    if (!majorCategory || !minorCategory || !taskName) {
      setDialogError("请先完整填写大类、小类与计划名称。");
      return;
    }
    if (!planDraft.startDate) {
      setDialogError("请填写计划起始日期。");
      return;
    }
    const serializedNodes = serializePlanNodes(planDraft.nodes);
    const nodeError = validatePlanNodes(planDraft.nodes);
    if (nodeError) {
      setDialogError(nodeError);
      return;
    }
    setDialogError("");
    await postEditorAction(planDraft.id ? "/api/lepid-eye/mutate" : "/api/lepid-eye/add", {
      ...(planDraft.id ? {
        action: "update",
        id: planDraft.id
      } : {}),
      entity: "plan",
      payload: {
        major_category: majorCategory,
        minor_category: minorCategory,
        task_name: taskName,
        start_date: planDraft.startDate,
        expected_due_date: planDraft.expectedDueDate || null,
        permission_level: Number(planDraft.permissionLevel),
        color: hexToRgbString(planDraft.color),
        note: planDraft.note.trim(),
        nodes: serializedNodes
      }
    });
  }
  async function deleteCurrentRecord(entity) {
    const currentId = entity === "event" ? eventDraft.id : planDraft.id;
    if (!currentId) return;
    if (!window.confirm(entity === "event" ? "确定删除这个事务吗？" : "确定删除这个计划吗？")) {
      return;
    }
    await postEditorAction("/api/lepid-eye/mutate", {
      entity,
      action: "delete",
      id: currentId,
      payload: {}
    });
  }
  async function postEditorAction(path, payload) {
    if (!editorKey) return;
    setIsSubmitting(true);
    try {
      await writeRecord(path, editorKey, payload);
      window.location.reload();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "操作失败");
    } finally {
      setIsSubmitting(false);
    }
  }
  const eventMinorOptions = useMemo(() => {
    const majorValue = eventDraft.majorMode === NEW_OPTION ? "" : eventDraft.majorSelect;
    return majorValue ? eventCategoryCatalog.minorMap.get(majorValue) ?? [] : [];
  }, [eventCategoryCatalog.minorMap, eventDraft.majorMode, eventDraft.majorSelect]);
  const recentEventTaskPresets = useMemo(() => {
    const majorValue = eventDraft.majorMode === NEW_OPTION ? "" : eventDraft.majorSelect;
    const minorValue = eventDraft.minorMode === NEW_OPTION ? "" : eventDraft.minorSelect;
    const nowTime = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, beijingNow.hour, 0, 0, 0).getTime();
    return buildRecentEventTaskPresets(editableEvents, majorValue, minorValue, nowTime);
  }, [beijingNow.day, beijingNow.hour, beijingNow.month, beijingNow.year, editableEvents, eventDraft.majorMode, eventDraft.majorSelect, eventDraft.minorMode, eventDraft.minorSelect]);
  const eventTaskNameOptions = useMemo(() => recentEventTaskPresets.map(preset => preset.taskName), [recentEventTaskPresets]);
  useEffect(() => {
    if (eventDraft.taskNameMode !== "existing") return;
    if (eventTaskNameOptions.includes(eventDraft.taskNameSelect)) return;
    setEventDraft(current => ({
      ...current,
      taskNameMode: NEW_OPTION,
      taskNameSelect: NEW_OPTION,
      taskNameInput: ""
    }));
  }, [eventDraft.taskNameMode, eventDraft.taskNameSelect, eventTaskNameOptions]);
  const planMinorOptions = useMemo(() => {
    const majorValue = planDraft.majorMode === NEW_OPTION ? "" : planDraft.majorSelect;
    return majorValue ? planCategoryCatalog.minorMap.get(majorValue) ?? [] : [];
  }, [planCategoryCatalog.minorMap, planDraft.majorMode, planDraft.majorSelect]);
  const isEventDialog = activeDialog === "event-create" || activeDialog === "event-edit";
  const isPlanDialog = activeDialog === "plan-create" || activeDialog === "plan-edit";
  const isSelectorDialog = activeDialog === "event-pick" || activeDialog === "plan-pick";
  const activeEventRecord = eventDraft.id ? editableEvents.find(item => item.id === eventDraft.id) ?? null : null;
  const activePlanRecord = planDraft.id ? editablePlans.find(item => item.id === planDraft.id) ?? null : null;
  return {
    isSubmitting,
    activeDialog,
    dialogError,
    selectorSort,
    setSelectorSort,
    selectorAddKind,
    setSelectorAddKind,
    selectorFilters,
    setSelectorFilters,
    selectorOpenGroups,
    setSelectorOpenGroups,
    selectorShowInactiveGroups,
    setSelectorShowInactiveGroups,
    eventDraft,
    setEventDraft,
    planDraft,
    setPlanDraft,
    openEditorFromRecord,
    openDialog,
    closeDialog,
    handleEventMajorModeChange,
    handlePlanMajorModeChange,
    applyEventTaskPreset,
    updatePlanNodeDraft,
    addPlanNodeDraft,
    syncFirstPlanNodeDate,
    removePlanNodeDraft,
    submitEvent,
    submitPlan,
    deleteCurrentRecord,
    currentSelectorEntity,
    selectorKindOptions,
    selectorGroups,
    eventMinorOptions,
    eventTaskNameOptions,
    planMinorOptions,
    isEventDialog,
    isPlanDialog,
    isSelectorDialog,
    activeEventRecord,
    activePlanRecord
  };
}
