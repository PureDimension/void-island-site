import type { components } from "@/client/api/generated/schema";
import type { useEditor } from "../hooks/useEditor";
type Overview = components["schemas"]["Overview"];
import AccountButton from "./AccountButton";

function getAccessLabel(mode: Overview["accessLevel"]) {
  const labels: Partial<Record<Overview["accessLevel"], string>> = { creator: "管理员", high: "最高", medium: "部分权限" };
  return labels[mode] ?? "公开权限";
}
export default function IntroductionPanel({ introLines, accessLevel, viewerName, isCreator, openDialog, isSubmitting, permissionMatrix, onSessionChanged }: Pick<Overview, "accessLevel" | "viewerName" | "permissionMatrix"> & { introLines: string[]; isCreator: boolean; isSubmitting: boolean; onSessionChanged: () => void; openDialog: ReturnType<typeof useEditor>["open"] }) {
  return <article className="panel doc-panel">
    <div className="eyebrow">Butterfly Eye</div>
    <h1 className="doc-title">蝶眼系统</h1>
    <div className="doc-intro">
      {introLines.map(line => <p key={line}>{line}</p>)}
    </div>
    <div className="access-banner">
      <div className="access-card">
        <span className="access-caption">当前权限等级</span>
        <strong>{getAccessLabel(accessLevel)}</strong>
      </div>
      <AccountButton {...{ viewerName, onSessionChanged }} />
    </div>
    {isCreator ? <div className="admin-actions-card" aria-label="管理员操作">
        {([["event", "事务"], ["plan", "计划"]] as const).map(([entity, kind]) =>
          (["create", "pick"] as const).map(action => (
            <button key={entity + action} className={`admin-action-btn ${entity}-${action === "pick" ? "edit" : "create"}`}
              onClick={() => openDialog(entity, action)} disabled={isSubmitting}>
              {action === "pick" ? "编辑" : "新增"}{kind}
            </button>
          )))}
      </div> : <div className="access-matrix" role="table" aria-label="权限访问矩阵">
        <div className="access-row access-head" role="row">
          <span role="columnheader">数据敏感等级</span>
          <span role="columnheader">当前权限可以访问的情况</span>
        </div>
        {permissionMatrix.map(row => <div key={row.level} className="access-row" role="row">
            <span role="cell">{row.level}</span>
            <span role="cell">{row.access}</span>
          </div>)}
      </div>}
  </article>;
}
