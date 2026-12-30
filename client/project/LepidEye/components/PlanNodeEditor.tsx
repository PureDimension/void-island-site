import type { DraftFields, NodeDraft } from "../model/recordDraft";
import { Field } from "./RecordFields";
import { PLAN_STATUS_OPTIONS } from "../model/constants";
import { createPlanNodeDraft, isPlanTerminalStatus } from "../model/plans";

export default function PlanNodeEditor({ draft, update }: DraftFields) {
  const { nodes: draftNodes, startDate } = draft;
  const nodes = draftNodes!;
  function addNode() {
    const latest = nodes.reduce<NodeDraft | null>((last, node) => !last || node.nodeDate >= last.nodeDate ? node : last, null);
    const next = createPlanNodeDraft({ nodeDate: latest?.nodeDate ?? startDate, progressValue: latest?.progressValue,
      status: isPlanTerminalStatus(latest?.status) ? "active" : latest?.status });
    update({ nodes: [...nodes, next] });
  }
  return <section className="plan-node-section">
    <div className="plan-node-section-head">
      <div><strong>计划节点</strong><p>节点记录计划从某一天开始进入的新状态与进度，最新节点就是当前视图。已完成和已废弃会自动把节点日期写入计划结束时间。</p></div>
      <button className="plan-node-add-btn" onClick={addNode}>新增节点</button>
    </div>
    {nodes.length ? <div className="plan-node-list">{nodes.map((node, index) => {
      const props = { draft: node, update: (patch: Partial<NodeDraft>) => update({ nodes: nodes.map(n => n === node ? { ...n, ...patch } : n) }) };
      return <div className="plan-node-card" key={node.clientId}>
        <div className="plan-node-card-head">
          <strong>节点 {index + 1}</strong>
          <button className="plan-node-remove-btn" onClick={() => update({ nodes: nodes.filter(n => n !== node) })}>删除节点</button>
        </div>
        <div className="plan-node-grid">
          <Field {...props} name="title" label="节点名称" wide placeholder="例如：完成结构拆分 / 提交第一版" />
          <Field {...props} name="nodeDate" label="节点日期" type="date" />
          <Field {...props} name="progressValue" label="节点进度" type="number" min="0" max="100" />
          <Field {...props} name="status" label="节点状态" options={PLAN_STATUS_OPTIONS} />
          <Field {...props} name="note" label="节点备注" wide rows={3} placeholder="记录这个节点对应的说明" />
        </div>
      </div>;
    })}</div> : <div className="plan-node-empty">当前还没有节点，可以在这里补充阶段里程碑。</div>}
  </section>;
}
