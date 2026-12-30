import type { Credentials } from "@/client/api/session";
import { useRef, useState } from "react";

import { lepidEyeSession } from "@/client/api/session";

export default function AccountButton({ viewerName, onSessionChanged }: { viewerName: string | null; onSessionChanged: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(credentials?: Credentials) {
    setBusy(true);
    setError("");
    try {
      await lepidEyeSession.change(credentials);
      onSessionChanged();
    } catch (cause) {
      setError(cause instanceof TypeError ? "无法连接登录服务，请重试" : (cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function openLogin() {
    dialog.current!.showModal();
    dialog.current!.querySelector<HTMLInputElement>('[name="account"]')!.focus();
  }

  function enter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!busy) submit(Object.fromEntries(new FormData(event.currentTarget)) as Credentials);
  }

  if (viewerName) return <>
    <div className="viewer-badge">
      <span className="access-caption">访问用户</span>
      <strong title={viewerName}>{viewerName}</strong>
      <button type="button" className="account-logout" aria-label="退出登录" title="退出登录"
        disabled={busy} onClick={() => submit()}>
        <img src="/logout_icon.png" width="16" height="16" alt="" />
      </button>
    </div>
    {error && <span role="alert" className="dialog-error">{error}</span>}
  </>;

  return <>
    <button type="button" className="access-card access-account" aria-haspopup="dialog" onClick={openLogin}>
      <strong>点击登录</strong>
    </button>
    <dialog ref={dialog} className="lepid-eye-dialog account-dialog" aria-labelledby="account-title"
      onCancel={event => { if (busy) event.preventDefault(); }}
      onClose={() => { dialog.current!.querySelector("form")!.reset(); setError(""); }}>
      <div className="dialog-head">
        <h3 id="account-title">登录蝶眼系统</h3>
        <button type="button" className="dialog-close" aria-label="关闭" disabled={busy}
          onClick={() => dialog.current!.close()}>×</button>
      </div>
      <form onSubmit={enter}>
        <div className="dialog-form">
          <label className="dialog-field wide"><span>账号</span>
            <input name="account" type="text" autoComplete="username" required /></label>
          <label className="dialog-field wide"><span>密码</span>
            <input name="password" type="password" autoComplete="current-password" required /></label>
        </div>
        {error && <p role="alert" className="dialog-error">{error}</p>}
        <div className="dialog-actions">
          <button type="submit" className="dialog-btn primary" disabled={busy}>{busy ? "登录中…" : "登录"}</button>
        </div>
      </form>
    </dialog>
  </>;
}
