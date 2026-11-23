import { statusLabel } from "../model/plans";
import { NEW_OPTION, PERMISSION_LEVEL_OPTIONS } from "../model/constants";
import PlanNodeEditor from "./PlanNodeEditor";
export default function PlanForm({
  activeDialog,
  activePlanRecord,
  planDraft,
  handlePlanMajorModeChange,
  planCategoryCatalog,
  setPlanDraft,
  planMinorOptions,
  syncFirstPlanNodeDate,
  addPlanNodeDraft,
  removePlanNodeDraft,
  updatePlanNodeDraft
}) {
  return <div className="dialog-form">
                {activeDialog === "plan-edit" && activePlanRecord ? <details className="dialog-summary">
                    <summary>当前编辑对象</summary>
                    <div className="dialog-summary-grid">
                      <span>{activePlanRecord.task_name}</span>
                      <span>{activePlanRecord.major_category} · {activePlanRecord.minor_category}</span>
                      <span>开始：{activePlanRecord.start_date}</span>
                      <span>状态：{statusLabel(activePlanRecord.currentStatus)}</span>
                    </div>
                  </details> : null}

                <label className="dialog-field">
                  <span>计划大类</span>
                  <select value={planDraft.majorMode === NEW_OPTION ? NEW_OPTION : planDraft.majorSelect} onChange={event => handlePlanMajorModeChange(event.target.value)}>
                    {planCategoryCatalog.majors.map(option => <option key={option} value={option}>
                        {option}
                      </option>)}
                    <option value={NEW_OPTION}>新增大类</option>
                  </select>
                </label>

                {planDraft.majorMode === NEW_OPTION && <label className="dialog-field">
                    <span>新大类名称</span>
                    <input type="text" value={planDraft.majorInput} onChange={event => setPlanDraft(current => ({
        ...current,
        majorInput: event.target.value
      }))} placeholder="例如：学习 / 工作 / 个人项目" />
                  </label>}

                <label className="dialog-field">
                  <span>计划小类</span>
                  <select value={planDraft.minorMode === NEW_OPTION ? NEW_OPTION : planDraft.minorSelect} onChange={event => {
        const value = event.target.value;
        setPlanDraft(current => ({
          ...current,
          minorMode: value === NEW_OPTION ? NEW_OPTION : "existing",
          minorSelect: value === NEW_OPTION ? NEW_OPTION : value,
          minorInput: ""
        }));
      }}>
                    {planMinorOptions.map(option => <option key={option} value={option}>
                        {option}
                      </option>)}
                    <option value={NEW_OPTION}>新增小类</option>
                  </select>
                </label>

                {planDraft.minorMode === NEW_OPTION && <label className="dialog-field">
                    <span>新小类名称</span>
                    <input type="text" value={planDraft.minorInput} onChange={event => setPlanDraft(current => ({
        ...current,
        minorInput: event.target.value
      }))} placeholder="例如：网站升级 / 论文整理 / 发版" />
                  </label>}

                <label className="dialog-field wide">
                  <span>计划名称</span>
                  <input type="text" value={planDraft.taskName} onChange={event => setPlanDraft(current => ({
        ...current,
        taskName: event.target.value
      }))} placeholder="写一个清晰的计划名称" />
                </label>

                <label className="dialog-field">
                  <span>起始日期</span>
                  <input type="date" value={planDraft.startDate} onChange={event => syncFirstPlanNodeDate(event.target.value)} />
                </label>

                <label className="dialog-field">
                  <span>期望截止</span>
                  <input type="date" value={planDraft.expectedDueDate} onChange={event => setPlanDraft(current => ({
        ...current,
        expectedDueDate: event.target.value
      }))} />
                </label>

                <label className="dialog-field">
                  <span>权限等级</span>
                  <select value={planDraft.permissionLevel} onChange={event => setPlanDraft(current => ({
        ...current,
        permissionLevel: event.target.value
      }))}>
                    {PERMISSION_LEVEL_OPTIONS.map(option => <option key={option.value} value={option.value}>
                        {option.label}
                      </option>)}
                  </select>
                </label>

                <label className="dialog-field color-field">
                  <span>渲染颜色</span>
                  <div className="dialog-color-control">
                    <input type="color" value={planDraft.color} onChange={event => setPlanDraft(current => ({
          ...current,
          color: event.target.value
        }))} />
                    <strong>{planDraft.color.toUpperCase()}</strong>
                  </div>
                </label>

                <label className="dialog-field wide">
                  <span>备注</span>
                  <textarea rows={4} value={planDraft.note} onChange={event => setPlanDraft(current => ({
        ...current,
        note: event.target.value
      }))} placeholder="鼠标悬浮时展示的说明信息" />
                </label>

                <PlanNodeEditor addPlanNodeDraft={addPlanNodeDraft} planDraft={planDraft} removePlanNodeDraft={removePlanNodeDraft} updatePlanNodeDraft={updatePlanNodeDraft} />
              </div>;
}
