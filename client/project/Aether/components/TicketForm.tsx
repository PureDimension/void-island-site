"use client";
import type { Credentials, Ticket as TicketDetails } from "@/client/api/session";


import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Ticket,
  User,
  X,
} from "lucide-react";

const ticketFields = [
  { name: "account", label: "UUID (账号)" },
  { name: "password", label: "PASSWORD (密码)" },
] as const;

export default function TicketForm({
  mode = "login",
  ticket,
  isDarkMode,
  busy,
  onLogin,
  onApply,
  onClose,
  showToast,
}: {
  mode?: "login" | "apply";
  ticket: TicketDetails | null;
  isDarkMode: boolean;
  busy: boolean;
  onLogin: (credentials: Credentials) => Promise<string | void>;
  onApply: (credentials: Credentials) => Promise<string | void>;
  onClose: () => void;
  showToast: (message: string, type?: string) => void;
}) {
  const [account, setAccount] = useState("");
  const [nickname, setNickname] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const activeMode = ticket ? "ticket" : mode;
  const isApply = activeMode === "apply";

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      showToast("已复制");
    } catch {
      showToast("复制失败，请手动复制", "error");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeMode === "ticket") {
      onClose();
      return;
    }

    const trimmedAccount = account.trim();
    if (!trimmedAccount) {
      setErrorMessage("请输入账号");
      return;
    }
    if (isApply && (nickname.trim().length < 2 || nickname.trim().length > 20)) {
      setErrorMessage("昵称长度需在2-20字之间");
      return;
    }
    if (!password) {
      setErrorMessage("请输入密码");
      return;
    }

    if (isApply && password !== confirmPassword) {
      setErrorMessage("两次输入的密码不一致，请重新确认");
      return;
    }

    setErrorMessage("");
    const credentials = { account: trimmedAccount, password };
    const error = isApply ? await onApply({ ...credentials, nickname: nickname.trim() }) : await onLogin(credentials);
    if (error) setErrorMessage(error);
  }

  // 临时车票创建成功：保留原有凭证卡展示样式
  if (ticket && ticket.expiresAt !== null) {
    const fieldStyle = `block w-full rounded-2xl p-4 text-left ${isDarkMode ? "bg-slate-900" : "bg-slate-50"}`;
    const caption = "block text-[10px] text-slate-500 uppercase tracking-widest mb-1";

    return (
      <form onSubmit={handleSubmit}>
        <h3
          id="train-ticket-title"
          className={`text-2xl font-bold mb-2 text-center ${isDarkMode ? "text-blue-400" : "text-blue-600"}`}
        >
          🎉 账户已创建
        </h3>
        <div className={`space-y-3 text-[13px] leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
          <p>您的临时账户已经创建成功！同一个主机再次访问该页面时将会<strong>自动登录</strong>。</p>
          <p>
            该账户将于
            <span className={isDarkMode ? "text-blue-300" : "text-blue-600"}>72 小时后到期</span>
            。若计划多主机登录或防止丢失，请务必记下以下凭证，刷新后将无法再次查看。
          </p>
          <p className="opacity-80">感谢您参与<strong>虹月台</strong>的测试，祝您在天境列车系统中玩得愉快！🚀</p>
        </div>
        <div className="space-y-4 my-8">
          {ticketFields.map(({ name, label }) => (
            <button
              type="button"
              key={name}
              className={`${fieldStyle} cursor-pointer active:scale-95 transition-transform`}
              onClick={() => copy(ticket[name]!)}
            >
              <span className={caption}>{label}</span>
              <span className="block text-2xl font-mono font-bold break-all">{ticket[name]}</span>
            </button>
          ))}
        </div>
        <button
          type="submit"
          disabled={busy}
          className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-2xl shadow-lg transition-colors"
        >
          记下了，进入天境列车
        </button>
      </form>
    );
  }

  if (ticket) {
    return (
      <div className="relative text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭弹窗"
          className={`absolute -top-2 -right-2 p-2 rounded-full transition-colors cursor-pointer ${
            isDarkMode
              ? "text-slate-400 hover:text-slate-200 hover:bg-slate-700/70"
              : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          }`}
        >
          <X className="w-4 h-4" />
        </button>

        <div
          className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center mb-4 ${
            isDarkMode
              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30"
              : "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/80"
          }`}
        >
          <CheckCircle2 className="w-7 h-7" />
        </div>

        <h3
          id="train-ticket-title"
          className={`text-xl font-bold tracking-tight ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}
        >
          永久车票已签发
        </h3>
        <p className={`text-xs mt-2 leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
          账号已创建，您已登录天境列车。
        </p>

        <div
          className={`my-6 rounded-2xl border p-4 text-left ${
            isDarkMode
              ? "bg-slate-900/70 border-slate-700/80"
              : "bg-slate-50/90 border-slate-200/80"
          }`}
        >
          <span className="block text-[11px] font-medium text-slate-400 mb-1">申请账号</span>
          <span className={`block text-base font-mono font-semibold break-all ${isDarkMode ? "text-slate-100" : "text-slate-800"}`}>
            {ticket.account}
          </span>
        </div>

        <p
          className={`text-[11px] rounded-xl px-3 py-2 mb-6 ${
            isDarkMode
              ? "bg-amber-500/10 text-amber-300/90 border border-amber-500/20"
              : "bg-amber-50 text-amber-700 border border-amber-200/70"
          }`}
        >
          请记住设置的账号和密码，以后可在「出示已有车票」中登录。
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-xl font-semibold text-sm text-white bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-lg shadow-amber-500/20 transition-all active:scale-[0.99] cursor-pointer"
        >
          完成并返回
        </button>
      </div>
    );
  }

  // 出示已有车票（登录）& 申请永久车票统一精致表单风格
  const labelStyle = `block text-xs font-semibold mb-1.5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`;
  const focusRing = isApply
    ? isDarkMode
      ? "focus-within:border-amber-400 focus-within:ring-amber-400/15"
      : "focus-within:border-amber-500 focus-within:ring-amber-500/15"
    : isDarkMode
      ? "focus-within:border-indigo-400 focus-within:ring-indigo-400/15"
      : "focus-within:border-indigo-500 focus-within:ring-indigo-500/15";

  const inputWrapper = `relative flex items-center rounded-xl border transition-all focus-within:ring-4 ${focusRing} ${
    isDarkMode
      ? "bg-slate-900/70 border-slate-700/80 hover:border-slate-600 focus-within:bg-slate-900"
      : "bg-slate-50/80 border-slate-200 hover:border-slate-300 focus-within:bg-white"
  }`;
  const inputClass = `w-full py-3 pl-10 pr-10 bg-transparent text-sm font-medium outline-none ${
    isDarkMode
      ? "text-slate-100 placeholder:text-slate-500"
      : "text-slate-900 placeholder:text-slate-400"
  }`;
  const iconClass = `w-4 h-4 absolute left-3.5 pointer-events-none ${
    isDarkMode ? "text-slate-500" : "text-slate-400"
  }`;
  const eyeBtnClass = `absolute right-2.5 p-1.5 rounded-lg transition-colors cursor-pointer ${
    isDarkMode
      ? "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
      : "text-slate-400 hover:text-slate-600 hover:bg-slate-100"
  }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="relative">
      <button
        type="button"
        disabled={busy}
        onClick={onClose}
        aria-label="关闭弹窗"
        className={`absolute -top-2 -right-2 p-2 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
          isDarkMode
            ? "text-slate-400 hover:text-slate-200 hover:bg-slate-700/70"
            : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        }`}
      >
        <X className="w-4 h-4" />
      </button>

      {/* 顶部检票主题徽章与标题 */}
      <div className="text-center">
        <div
          className={`mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-3.5 ${
            isApply
              ? isDarkMode
                ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25"
                : "bg-amber-50 text-amber-600 ring-1 ring-amber-200/80"
              : isDarkMode
                ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-400/25"
                : "bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100"
          }`}
        >
          {isApply ? <Sparkles className="w-6 h-6" /> : <Ticket className="w-6 h-6" />}
        </div>

        <h3
          id="train-ticket-title"
          className={`text-xl font-bold tracking-tight ${isDarkMode ? "text-slate-100" : "text-slate-900"}`}
        >
          {isApply ? "申请永久车票" : "出示已有车票"}
        </h3>
        <p className={`text-xs mt-1.5 leading-relaxed ${isDarkMode ? "text-slate-400" : "text-slate-500"}`}>
          {isApply
            ? "设置您的天境账号与密码，签发后即可登车"
            : "输入天境列车账号与密码，核验通过即可登车"}
        </p>
      </div>

      {/* 车票虚线分割 */}
      <div
        className={`my-5 border-t border-dashed ${
          isDarkMode ? "border-slate-700/80" : "border-slate-200"
        }`}
      />

      {/* 表单输入区 */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="aether-ticket-account" className={`text-xs font-semibold ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}>
              账号
            </label>
            {!isApply && (
              <span className={`text-[11px] font-mono ${isDarkMode ? "text-slate-500" : "text-slate-400"}`}>
                UUID
              </span>
            )}
          </div>
          <div className={inputWrapper}>
            <User className={iconClass} />
            <input
              id="aether-ticket-account"
              name="account"
              type="text"
              autoComplete="username"
              value={account}
              disabled={busy}
              onChange={(e) => {
                setAccount(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder={isApply ? "请输入期望使用的账号" : "请输入账号或 9 位 UUID"}
              className={`${inputClass} pr-3.5 font-mono`}
            />
          </div>
        </div>

        {isApply && (
          <div>
            <label htmlFor="aether-ticket-nickname" className={labelStyle}>昵称</label>
            <div className={inputWrapper}>
              <User className={iconClass} />
              <input id="aether-ticket-nickname" name="nickname" autoComplete="nickname"
                value={nickname} disabled={busy} required maxLength={20}
                onChange={event => { setNickname(event.target.value); setErrorMessage(""); }}
                placeholder="乘客昵称（2–20 个字符）" className={inputClass} />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="aether-ticket-password" className={labelStyle}>
            密码
          </label>
          <div className={inputWrapper}>
            <Lock className={iconClass} />
            <input
              id="aether-ticket-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={isApply ? "new-password" : "current-password"}
              value={password}
              disabled={busy}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder={isApply ? "请设置登录密码" : "请输入登录密码"}
              className={inputClass}
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "隐藏密码" : "显示密码"}
              className={eyeBtnClass}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {isApply && (
          <div>
            <label htmlFor="aether-ticket-confirm-password" className={labelStyle}>
              确认密码
            </label>
            <div className={inputWrapper}>
              <ShieldCheck className={iconClass} />
              <input
                id="aether-ticket-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                disabled={busy}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                placeholder="请再次输入密码"
                className={inputClass}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? "隐藏确认密码" : "显示确认密码"}
                className={eyeBtnClass}
              >
                {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium ${
              isDarkMode
                ? "bg-red-500/15 text-red-300 border border-red-500/25"
                : "bg-red-50 text-red-600 border border-red-200/80"
            }`}
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      {/* 操作按钮区 */}
      <div className="mt-6 space-y-2">
        <button
          type="submit"
          disabled={busy}
          className={`w-full py-3.5 rounded-xl font-semibold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
            isApply
              ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 shadow-amber-500/20"
              : "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-indigo-500/25"
          }`}
        >
          {busy && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {busy
              ? isApply
                ? "正在提交申请..."
                : "正在核验车票..."
              : isApply
                ? "提交永久车票申请"
                : "核验并登车"}
          </span>
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className={`w-full py-2.5 rounded-xl text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer ${
            isDarkMode
              ? "text-slate-400 hover:text-slate-200 hover:bg-slate-700/50"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-100"
          }`}
        >
          取消
        </button>
      </div>
    </form>
  );
}
