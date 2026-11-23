import { formatDateTimeDisplay } from "../model/dates";
import { NEW_OPTION, EVENT_REPEAT_OPTIONS, EVENT_NATURE_OPTIONS, PERMISSION_LEVEL_OPTIONS } from "../model/constants";
export default function EventForm({
  activeDialog,
  activeEventRecord,
  eventDraft,
  handleEventMajorModeChange,
  eventCategoryCatalog,
  setEventDraft,
  eventMinorOptions,
  applyEventTaskPreset,
  eventTaskNameOptions
}) {
  return <div className="dialog-form">
                {activeDialog === "event-edit" && activeEventRecord ? <details className="dialog-summary">
                    <summary>当前编辑对象</summary>
                    <div className="dialog-summary-grid">
                      <span>{activeEventRecord.task_name}</span>
                      <span>{activeEventRecord.major_category} · {activeEventRecord.minor_category}</span>
                      <span>{formatDateTimeDisplay(activeEventRecord.start_at)}</span>
                      <span>{formatDateTimeDisplay(activeEventRecord.end_at)}</span>
                    </div>
                  </details> : null}

                <label className="dialog-field">
                  <span>事务大类</span>
                  <select value={eventDraft.majorMode === NEW_OPTION ? NEW_OPTION : eventDraft.majorSelect} onChange={event => handleEventMajorModeChange(event.target.value)}>
                    {eventCategoryCatalog.majors.map(option => <option key={option} value={option}>
                        {option}
                      </option>)}
                    <option value={NEW_OPTION}>新增大类</option>
                  </select>
                </label>

                {eventDraft.majorMode === NEW_OPTION && <label className="dialog-field">
                    <span>新大类名称</span>
                    <input type="text" value={eventDraft.majorInput} onChange={event => setEventDraft(current => ({
        ...current,
        majorInput: event.target.value
      }))} placeholder="例如：创作 / 研究 / 旅行" />
                  </label>}

                <label className="dialog-field">
                  <span>事务小类</span>
                  <select value={eventDraft.minorMode === NEW_OPTION ? NEW_OPTION : eventDraft.minorSelect} onChange={event => {
        const value = event.target.value;
        setEventDraft(current => ({
          ...current,
          minorMode: value === NEW_OPTION ? NEW_OPTION : "existing",
          minorSelect: value === NEW_OPTION ? NEW_OPTION : value,
          minorInput: "",
          taskNameMode: NEW_OPTION,
          taskNameSelect: NEW_OPTION,
          taskNameInput: ""
        }));
      }}>
                    {eventMinorOptions.map(option => <option key={option} value={option}>
                        {option}
                      </option>)}
                    <option value={NEW_OPTION}>新增小类</option>
                  </select>
                </label>

                {eventDraft.minorMode === NEW_OPTION && <label className="dialog-field">
                    <span>新小类名称</span>
                    <input type="text" value={eventDraft.minorInput} onChange={event => setEventDraft(current => ({
        ...current,
        minorInput: event.target.value
      }))} placeholder="例如：蝶眼系统 / 例会 / 复盘" />
                  </label>}

                <label className="dialog-field wide">
                  <span>事务名称</span>
                  <select value={eventDraft.taskNameMode === NEW_OPTION ? NEW_OPTION : eventDraft.taskNameSelect} onChange={event => {
        const value = event.target.value;
        if (value === NEW_OPTION) {
          setEventDraft(current => ({
            ...current,
            taskNameMode: NEW_OPTION,
            taskNameSelect: NEW_OPTION,
            taskNameInput: ""
          }));
          return;
        }
        applyEventTaskPreset(value);
      }}>
                    {eventTaskNameOptions.map(option => <option key={option} value={option}>
                        {option}
                      </option>)}
                    <option value={NEW_OPTION}>新增事务名称</option>
                  </select>
                </label>

                {eventDraft.taskNameMode === NEW_OPTION && <label className="dialog-field wide">
                    <span>新事务名称</span>
                    <input type="text" value={eventDraft.taskNameInput} onChange={event => setEventDraft(current => ({
        ...current,
        taskNameInput: event.target.value
      }))} placeholder="写一个清晰的事务名称" />
                  </label>}

                <label className="dialog-field">
                  <span>开始时间</span>
                  <input type="datetime-local" value={eventDraft.startAt} onChange={event => setEventDraft(current => ({
        ...current,
        startAt: event.target.value
      }))} />
                </label>

                <label className="dialog-field">
                  <span>持续时间（分钟）</span>
                  <input type="text" inputMode="numeric" value={eventDraft.durationMinutes} onChange={event => setEventDraft(current => ({
        ...current,
        durationMinutes: event.target.value
      }))} />
                </label>

                <label className="dialog-field">
                  <span>重复方式</span>
                  <select value={eventDraft.repeatType} onChange={event => setEventDraft(current => ({
        ...current,
        repeatType: event.target.value,
        repeatUntil: event.target.value === "none" ? "" : current.repeatUntil
      }))}>
                    {EVENT_REPEAT_OPTIONS.map(option => <option key={option.value} value={option.value}>
                        {option.label}
                      </option>)}
                  </select>
                </label>

                <label className="dialog-field">
                  <span>事务性质</span>
                  <select value={eventDraft.nature} onChange={event => setEventDraft(current => ({
        ...current,
        nature: event.target.value
      }))}>
                    {EVENT_NATURE_OPTIONS.map(option => <option key={option.value} value={option.value}>
                        {option.label}
                      </option>)}
                  </select>
                </label>

                {eventDraft.repeatType !== "none" && <label className="dialog-field">
                    <span>重复截止</span>
                    <input type="date" value={eventDraft.repeatUntil} onChange={event => setEventDraft(current => ({
        ...current,
        repeatUntil: event.target.value
      }))} />
                  </label>}

                <label className="dialog-field">
                  <span>权限等级</span>
                  <select value={eventDraft.permissionLevel} onChange={event => setEventDraft(current => ({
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
                    <input type="color" value={eventDraft.color} onChange={event => setEventDraft(current => ({
          ...current,
          color: event.target.value
        }))} />
                    <strong>{eventDraft.color.toUpperCase()}</strong>
                  </div>
                </label>

                <label className="dialog-field wide">
                  <span>备注</span>
                  <textarea rows={4} value={eventDraft.note} onChange={event => setEventDraft(current => ({
        ...current,
        note: event.target.value
      }))} placeholder="鼠标悬浮时展示的说明信息" />
                </label>
              </div>;
}
