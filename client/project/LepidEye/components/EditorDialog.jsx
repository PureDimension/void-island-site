import RecordSelector from "./RecordSelector";
import EventForm from "./EventForm";
import PlanForm from "./PlanForm";
export default function EditorDialog({
  closeDialog,
  activeDialog,
  isSubmitting,
  isSelectorDialog,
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
  openEditorFromRecord,
  isEventDialog,
  activeEventRecord,
  eventDraft,
  handleEventMajorModeChange,
  setEventDraft,
  eventMinorOptions,
  applyEventTaskPreset,
  eventTaskNameOptions,
  isPlanDialog,
  activePlanRecord,
  planDraft,
  handlePlanMajorModeChange,
  setPlanDraft,
  planMinorOptions,
  syncFirstPlanNodeDate,
  addPlanNodeDraft,
  removePlanNodeDraft,
  updatePlanNodeDraft,
  dialogError,
  deleteCurrentRecord,
  submitEvent,
  submitPlan
}) {
  return <div className="lepid-eye-dialog-root" role="presentation" onClick={closeDialog}>
          <div className="lepid-eye-dialog-backdrop" aria-hidden="true" />
          <section className="lepid-eye-dialog" role="dialog" aria-modal="true" aria-labelledby="lepid-eye-dialog-title" onClick={event => event.stopPropagation()}>
            <div className="dialog-head">
              <div>
                <div className="dialog-eyebrow">Butterfly Eye</div>
                <h3 id="lepid-eye-dialog-title">
                  {activeDialog === "event-create" && "新增事务"}
                  {activeDialog === "plan-create" && "新增计划"}
                  {activeDialog === "event-pick" && "选择要编辑的事务"}
                  {activeDialog === "plan-pick" && "选择要编辑的计划"}
                  {activeDialog === "event-edit" && "编辑事务"}
                  {activeDialog === "plan-edit" && "编辑计划"}
                </h3>
              </div>
              <button type="button" className="dialog-close" onClick={closeDialog} disabled={isSubmitting} aria-label="关闭弹窗">
                ×
              </button>
            </div>

            {isSelectorDialog ? <RecordSelector selectorAddKind={selectorAddKind} setSelectorAddKind={setSelectorAddKind} selectorKindOptions={selectorKindOptions} setSelectorFilters={setSelectorFilters} currentSelectorEntity={currentSelectorEntity} planCategoryCatalog={planCategoryCatalog} eventCategoryCatalog={eventCategoryCatalog} selectorSort={selectorSort} setSelectorSort={setSelectorSort} selectorFilters={selectorFilters} selectorGroups={selectorGroups} selectorShowInactiveGroups={selectorShowInactiveGroups} setSelectorOpenGroups={setSelectorOpenGroups} setSelectorShowInactiveGroups={setSelectorShowInactiveGroups} selectorOpenGroups={selectorOpenGroups} openEditorFromRecord={openEditorFromRecord} /> : isEventDialog ? <EventForm activeDialog={activeDialog} activeEventRecord={activeEventRecord} eventDraft={eventDraft} handleEventMajorModeChange={handleEventMajorModeChange} eventCategoryCatalog={eventCategoryCatalog} setEventDraft={setEventDraft} eventMinorOptions={eventMinorOptions} applyEventTaskPreset={applyEventTaskPreset} eventTaskNameOptions={eventTaskNameOptions} /> : isPlanDialog ? <PlanForm activeDialog={activeDialog} activePlanRecord={activePlanRecord} planDraft={planDraft} handlePlanMajorModeChange={handlePlanMajorModeChange} planCategoryCatalog={planCategoryCatalog} setPlanDraft={setPlanDraft} planMinorOptions={planMinorOptions} syncFirstPlanNodeDate={syncFirstPlanNodeDate} addPlanNodeDraft={addPlanNodeDraft} removePlanNodeDraft={removePlanNodeDraft} updatePlanNodeDraft={updatePlanNodeDraft} /> : null}

            {dialogError ? <div className="dialog-error">{dialogError}</div> : null}

            <div className="dialog-actions">
              {(activeDialog === "event-edit" || activeDialog === "plan-edit") && <button type="button" className="dialog-btn danger" onClick={() => deleteCurrentRecord(activeDialog.startsWith("plan") ? "plan" : "event")} disabled={isSubmitting}>
                  删除
                </button>}
              <button type="button" className="dialog-btn secondary" onClick={closeDialog} disabled={isSubmitting}>
                取消
              </button>
              {isEventDialog && <button type="button" className="dialog-btn primary" onClick={submitEvent} disabled={isSubmitting}>
                  {isSubmitting ? "提交中…" : activeDialog === "event-create" ? "确认新增" : "保存修改"}
                </button>}
              {isPlanDialog && <button type="button" className="dialog-btn primary" onClick={submitPlan} disabled={isSubmitting}>
                  {isSubmitting ? "提交中…" : activeDialog === "plan-create" ? "确认新增" : "保存修改"}
                </button>}
            </div>
          </section>
        </div>;
}
