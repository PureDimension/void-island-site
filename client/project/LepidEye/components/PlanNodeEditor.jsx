import { PLAN_STATUS_OPTIONS } from "../model/constants";
export default function PlanNodeEditor({
  addPlanNodeDraft,
  planDraft,
  removePlanNodeDraft,
  updatePlanNodeDraft
}) {
  return <section className="plan-node-section">
                  <div className="plan-node-section-head">
                    <div>
                      <strong>计划节点</strong>
                      <p>节点记录计划从某一天开始进入的新状态与进度，最新节点就是当前视图。已完成和已废弃会自动把节点日期写入计划结束时间。</p>
                    </div>
                    <button type="button" className="plan-node-add-btn" onClick={addPlanNodeDraft}>
                      新增节点
                    </button>
                  </div>

                  {planDraft.nodes.length ? <div className="plan-node-list">
                      {planDraft.nodes.map((node, index) => <div key={node.clientId} className="plan-node-card">
                          <div className="plan-node-card-head">
                            <strong>节点 {index + 1}</strong>
                            <button type="button" className="plan-node-remove-btn" onClick={() => removePlanNodeDraft(node.clientId)}>
                              删除节点
                            </button>
                          </div>

                          <div className="plan-node-grid">
                            <label className="dialog-field wide">
                              <span>节点名称</span>
                              <input type="text" value={node.title} onChange={event => updatePlanNodeDraft(node.clientId, {
              title: event.target.value
            })} placeholder="例如：完成结构拆分 / 提交第一版" />
                            </label>

                            <label className="dialog-field">
                              <span>节点日期</span>
                              <input type="date" value={node.nodeDate} onChange={event => updatePlanNodeDraft(node.clientId, {
              nodeDate: event.target.value
            })} />
                            </label>

                            <label className="dialog-field">
                              <span>节点进度</span>
                              <input type="number" min="0" max="100" value={node.progressValue} onChange={event => updatePlanNodeDraft(node.clientId, {
              progressValue: event.target.value
            })} />
                            </label>

                            <label className="dialog-field">
                              <span>节点状态</span>
                              <select value={node.status} onChange={event => updatePlanNodeDraft(node.clientId, {
              status: event.target.value
            })}>
                                {PLAN_STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>)}
                              </select>
                            </label>

                            <label className="dialog-field wide">
                              <span>节点备注</span>
                              <textarea rows={3} value={node.note} onChange={event => updatePlanNodeDraft(node.clientId, {
              note: event.target.value
            })} placeholder="记录这个节点对应的说明" />
                            </label>
                          </div>
                        </div>)}
                    </div> : <div className="plan-node-empty">当前还没有节点，可以在这里补充阶段里程碑。</div>}
                </section>;
}
