import { getAccessLabel } from "../model/visibility";
export default function IntroductionPanel({
  docPanelRef,
  introLines,
  accessLevel,
  viewerName,
  isCreator,
  openDialog,
  isSubmitting,
  permissionMatrix
}) {
  return <article ref={docPanelRef} className="panel doc-panel">
            <div className="eyebrow">Butterfly Eye</div>
            <h1 className="doc-title">蝶眼系统</h1>
            <div className="doc-intro">
              {introLines.map(line => <p key={line}>{line}</p>)}
            </div>
            <div className="access-banner" aria-label={`当前权限等级：${getAccessLabel(accessLevel)}`}>
              {viewerName ? <div className="viewer-badge" aria-label={`访问用户：${viewerName}`}>
                  <span className="viewer-badge-label">访问用户</span>
                  <strong>{viewerName}</strong>
                </div> : null}
              <span className="access-arrow left" aria-hidden="true" />
              <div className="access-core">
                <div className="access-caption">当前权限等级</div>
                <div className="access-level">{getAccessLabel(accessLevel)}</div>
              </div>
              <span className="access-arrow right" aria-hidden="true" />
            </div>
            {isCreator ? <div className="admin-actions-card" aria-label="管理员操作">
                <button type="button" className="admin-action-btn event-create" onClick={() => openDialog("event-create")} disabled={isSubmitting}>
                  新增事务
                </button>
                <button type="button" className="admin-action-btn event-edit" onClick={() => openDialog("event-pick")} disabled={isSubmitting}>
                  编辑事务
                </button>
                <button type="button" className="admin-action-btn plan-create" onClick={() => openDialog("plan-create")} disabled={isSubmitting}>
                  新增计划
                </button>
                <button type="button" className="admin-action-btn plan-edit" onClick={() => openDialog("plan-pick")} disabled={isSubmitting}>
                  编辑计划
                </button>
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
