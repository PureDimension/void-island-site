"use client";
import type { Socket } from "socket.io-client";
import type { Credentials, Ticket } from "@/client/api/session";
import type { Feedback, LobbySnapshot, ProfileField } from "@/contracts/aether";
import type { ManualId } from "./api";


import TicketForm from "@/client/project/Aether/components/TicketForm";
import AetherLoading from "@/client/project/Aether/components/AetherLoading";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTrain } from "./connection";
import OnlinePassengers from "./components/OnlinePassengers";
import ReturnMenus from "@/client/shared/components/ReturnMenus";
import { useTheme } from "@/client/shared/state/theme";
import { ManualDialog, ManualLinks } from "./components/Manuals";
// 假设你通过 Context 或 Props 获取主题，这里预留变量
// 如果你的项目使用特定的 class 如 .dark，本代码已做自动适配

export default function AetherClient() {
  const { socket, user, authChecked, logout, signIn } = useTrain();
  const router = useRouter();
  const [lobby, setLobby] = useState<(LobbySnapshot & { socket: Socket; connectionId?: string }) | null>(null);
  const { players: onlineUsers = [], rooms = [] } = lobby?.socket === socket ? lobby! : {};
  const myRoomId = onlineUsers.find(player => player.playerId === user?.uuid)?.roomId;
  const { isDarkMode } = useTheme();
  const [isEditing, setIsEditing] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [profileInput, setProfileInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [timeLeft, setTimeLeft] = useState("");

  // UI 交互
  const [ticketModalMode, setTicketModalMode] = useState<"login" | "apply" | null>(null);
  const [busy, setBusy] = useState(false);
  const [newAccountInfo, setNewAccountInfo] = useState<Ticket | null>(null);
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false); // 控制头像弹窗
  const [manual, setManual] = useState<ManualId | null>(null);
	const [isMobile, setIsMobile] = useState(false);
	useEffect(() => {
		function handleResize() {
			setIsMobile(window.innerWidth <= 768);
		}
		handleResize();
		window.addEventListener("resize", handleResize);
		return () => window.removeEventListener("resize", handleResize);
	}, []);
  const showToast = (message: string, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const calculateTimeLeft = useCallback((expiry?: string | null) => {
    if (!expiry) return "";
    const diff = +new Date(expiry) - Date.now();
    if (diff <= 0) return "已到期";
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `剩余 ${h}小时 ${m}分`;
  }, []);

  useEffect(() => {
    setProfileInput(user?.profile ?? "");
    setNameInput(user?.username ?? "");
    setTimeLeft(calculateTimeLeft(user?.expiredAt));
  }, [user, calculateTimeLeft]);

  useEffect(() => {
    if (!socket) return;
    const subscribe = () => socket.emit("lobby:subscribe");
    const showRoom = (roomId: string) => router.push(`/project/Aether/room/${roomId}`);
    const listeners = {
      connect: subscribe,
      connect_error: (error: Error) => showToast(error.message, "error"),
      "lobby:snapshot": (snapshot: LobbySnapshot) => setLobby(current => {
        if (current?.connectionId === socket.id && current!.version > snapshot.version) return current;
        return { ...snapshot, socket, connectionId: socket.id };
      }),
      "op-feedback": (feedback: Feedback) => showToast(feedback.message, feedback.type),
      "update-success": ({ field }: { field: ProfileField }) => {
        showToast({ username: "昵称修改成功", profile: "个人资料修改成功", currentAvatar: "头像更换成功" }[field]);
        if (field === "username") setIsEditingName(false);
        if (field === "profile") setIsEditing(false);
        if (field === "currentAvatar") setShowAvatarModal(false);
      },
      "room-joined": showRoom,
      "room-created": ({ roomId }: { roomId: string }) => showRoom(roomId),
      "room-conflict": ({ currentRoomId }: { currentRoomId: string }) => {
        if (confirm(`你已在站台 ${currentRoomId} 中。请先退出该站台再加入，是否跳转至原站台？`)) showRoom(currentRoomId);
      },
    };
    for (const [event, listener] of Object.entries(listeners)) socket.on(event, listener);
    if (socket.connected) subscribe();
    return () => {
      for (const [event, listener] of Object.entries(listeners)) socket.off(event, listener);
      if (socket.connected) socket.emit("lobby:unsubscribe");
    };
  }, [socket, router]);

  useEffect(() => {
    if (!user?.expiredAt) return;
    const timer = setInterval(() => setTimeLeft(calculateTimeLeft(user.expiredAt)), 60000);
    return () => clearInterval(timer);
  }, [user, calculateTimeLeft]);

  useEffect(() => {
    if (!ticketModalMode || newAccountInfo) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        setTicketModalMode(null);
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [ticketModalMode, newAccountInfo, busy]);

  async function submitSession(credentials?: Credentials | Record<string, never>, ticketUrl?: string) {
    if (busy) return;
    if (!credentials) {
      logout();
      setLobby(null);
      return;
    }
    setBusy(true);
    try {
      const result = await signIn(credentials, ticketUrl);
      if (ticketUrl) setNewAccountInfo(result as Ticket | null);
      setTicketModalMode(null);
    } catch (error) {
      if (ticketModalMode) return (error as Error).message;
      showToast((error as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, action: () => void) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); action(); }
  };

  // 当权限检查未完成或 Socket 未连接时显示
  if (!authChecked) {
    return <AetherLoading />;
  }

  return (
    <main className={`relative min-h-screen w-full flex flex-col md:flex-row transition-colors duration-700 ${isDarkMode ? "text-slate-100" : "text-slate-800"} font-sans overflow-x-hidden`}>
     
      {/* 1. 适配最右上角的返回按钮 */}
      <div className="fixed top-0 right-0 z-[100]">
        <ReturnMenus />
      </div>

      {/* 2. 动态背景层 */}
      <div className={`fixed inset-0 z-[-2] transition-colors duration-1000 ${
        isDarkMode
        ? "bg-gradient-to-b from-[#0f172a] via-[#1e1b4b] to-[#020617]"
        : "bg-gradient-to-b from-[#b3e5fc] via-[#e1f5fe] to-[#ffffff]"
      }`} />
     
      {/* 3. 日夜变换的装饰物 (云朵/星空) */}
      <div className="fixed inset-0 z-[-1] opacity-60 pointer-events-none">
        <div className={`cloud cloud-1 ${isDarkMode ? 'star-style' : ''}`} />
        <div className={`cloud cloud-2 ${isDarkMode ? 'star-style' : ''}`} />
        <div className={`cloud cloud-3 ${isDarkMode ? 'star-style' : ''}`} />
      </div>

    {/* 4. 操作反馈 Toast */}
    {toast && (
      <div 
        className={`
          fixed top-10 z-[140] px-8 py-3 rounded-full
          backdrop-blur-xl shadow-2xl border 
          transition-all animate-bounce-in
          /* 核心修改：不使用 -translate-x-1/2 */
          left-1/2 
          -ml-[fit-content] /* 占位符，实际逻辑如下 */
          ${toast.type === 'error' 
            ? 'bg-red-500/90 border-red-400 text-white' 
            : (isDarkMode ? 'bg-blue-500/80 border-blue-400 text-white' : 'bg-white/80 border-blue-200 text-blue-600')
          }
        `}
        style={{
          width: 'max-content',
          transformOrigin: 'center center', // 确保动画从中心弹起
          left: '50%',
          transform: 'translateX(-50%)', // 如果动画里没写死 translate，这里依然可以用
        }}
      >
        {toast.message}
      </div>
    )}

      {(ticketModalMode || newAccountInfo) && (
        <div
          onClick={() => {
            if (!busy && !newAccountInfo) setTicketModalMode(null);
          }}
          className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="train-ticket-title"
            onClick={(event) => event.stopPropagation()}
            className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-white'} rounded-[2.5rem] p-8 max-w-[400px] w-full max-h-full overflow-y-auto shadow-2xl border animate-fade-in`}
          >
            <TicketForm
              key={newAccountInfo ? "receipt" : ticketModalMode}
              mode={ticketModalMode || "login"}
              ticket={newAccountInfo}
              isDarkMode={isDarkMode}
              busy={busy}
              onLogin={submitSession}
              onApply={credentials => submitSession(credentials, "/api/v1/projects/aether/tickets/permanent")}
              onClose={() => {
                setTicketModalMode(null);
                setNewAccountInfo(null);
              }}
              showToast={showToast}
            />
          </div>
        </div>
      )}

      {showAvatarModal && user && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
          <div className={`${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-white'} rounded-[2.5rem] p-8 max-w-md w-full shadow-2xl border animate-fade-in`}>
            <div className="flex justify-between items-center mb-6">
              <h3 className={`text-xl font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>选择头像</h3>
              <button onClick={() => setShowAvatarModal(false)} className="text-slate-500 hover:text-red-500 transition-colors">关闭</button>
            </div>
           
            <div className="grid grid-cols-4 gap-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {user.unlockedAvatars.map((av) => (
                <div
                  key={av}
                  onClick={() => socket?.connected && socket.emit("update-profile", {
                    field: "currentAvatar",
                    value: av
                  })}
                  className={`relative aspect-square rounded-2xl overflow-hidden cursor-pointer transition-all hover:scale-110 active:scale-95 border-2 ${
                    user.currentAvatar === av
                      ? 'border-blue-500 ring-4 ring-blue-500/20'
                      : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={`/avatar/${av}.png`} alt="avatar-option" className="w-full h-full object-cover" />
                  {user.currentAvatar === av && (
                    <div className="absolute inset-0 bg-blue-500/20 flex items-center justify-center text-white text-xs font-bold">使用中</div>
                  )}
                </div>
              ))}
            </div>
            <p className="mt-6 text-[10px] text-slate-500 text-center opacity-60 tracking-widest uppercase">
              未来将会投放若干限定头像，可通过活动解锁
            </p>
          </div>
        </div>
      )}
      {/* 6. 侧边栏 (Sidebar) */}
      <aside className={`z-20 w-full md:w-80 md:min-h-screen border-b md:border-b-0 md:border-r p-6 flex flex-col shadow-2xl transition-all duration-700 ${
        isDarkMode ? "bg-slate-900/40 border-slate-800" : "bg-white/30 border-white/50 backdrop-blur-xl"
      }`}>
        <div className="h-12 md:hidden"></div>

        {user ? (
          <div className="flex flex-col h-full animate-fade-in">
            {/* 用户头像与信息区 */}
            <div className="flex items-center space-x-4 mb-8">
              <div 
                onClick={() => setShowAvatarModal(true)}
                className="w-16 h-16 rounded-full border-2 border-white shadow-xl animate-pulse-slow overflow-hidden flex-shrink-0 cursor-pointer hover:ring-4 hover:ring-blue-400/50 transition-all group relative"
              >
                <img src={`/avatar/${user.currentAvatar}.png`} alt="avatar" className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[8px] text-white font-bold">更换</div>
              </div>

              <div className="flex-1 min-w-0">
                {isEditingName ? (
                  <input
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    onBlur={() => {
                      if (nameInput === user.username) {
                        setIsEditingName(false);
                      } else {
                        socket?.connected && socket.emit("update-profile", { field: "username", value: nameInput });
                      }
                    }}
                    onKeyDown={e => handleKeyDown(e, () => socket?.connected && socket.emit("update-profile", { field: "username", value: nameInput }))}
                    className={`w-full bg-transparent border-b-2 font-bold text-lg outline-none ${isDarkMode ? 'border-blue-500 text-white' : 'border-blue-400 text-blue-900'}`} autoFocus
                  />
                ) : (
                  <div className="flex items-center group">
                    <h3 className={`font-bold text-lg truncate ${isDarkMode ? 'text-white' : 'text-blue-900'}`}>{user.username}</h3>
                    
                    {/* 编辑图标 */}
                    <button onClick={() => { setNameInput(user.username); setIsEditingName(true); }} className="ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <img src="/edit_icon.png" className={`w-3 h-3 ${isDarkMode ? 'invert' : ''}`} alt="edit" />
                    </button>

                    {/* 退出登录图标 (新增) */}
                    <button 
                      disabled={busy} onClick={() => submitSession()}
                      className="ml-auto p-1 hover:bg-red-500/20 rounded-lg transition-all active:scale-90 group/logout"
                      title="退出登录"
                    >
                      <img 
                        src="/logout_icon.png" 
                        className={`w-4 h-4 transition-all group-hover/logout:brightness-125 ${isDarkMode ? 'invert' : ''}`} 
                        alt="logout" 
                      />
                    </button>
                  </div>
                )}
                <p className="text-[10px] font-mono text-slate-500 mt-1">ID: {user.account}</p>
              </div>
            </div>

            {/* 账户时长 */}
            <div className={`mb-6 p-4 rounded-2xl border transition-colors ${isDarkMode ? 'bg-slate-800/50 border-slate-700' : 'bg-white/40 border-white/50'}`}>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">账户剩余时长</p>
              <p className={`text-sm font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{user.role === "admin" ? "🛡️ 永久特权" : user.expiredAt ? `⏳ ${timeLeft}` : "长期有效"}</p>
            </div>

            {/* 个人介绍区 */}
            <div className="flex-shrink-0">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-slate-500 uppercase tracking-widest">个人资料</p>
                <button onClick={() => isEditing ? (profileInput === user.profile ? setIsEditing(false) : socket?.connected && socket.emit("update-profile", { field: "profile", value: profileInput })) : setIsEditing(true)}>
                  <img src="/edit_icon.png" className={`w-4 h-4 transition-all ${isEditing ? 'rotate-90 opacity-100' : 'opacity-50'} ${isDarkMode ? 'invert' : ''}`} />
                </button>
              </div>
              <div className={`border rounded-2xl p-4 min-h-[100px] transition-all ${isDarkMode ? 'bg-slate-900/50 border-slate-700' : 'bg-white/40 border-white/60'}`}>
                {isEditing ? (
                  <textarea
                    value={profileInput}
                    onChange={e => setProfileInput(e.target.value)}
                    className="w-full bg-transparent border-none focus:ring-0 text-xs h-20 resize-none outline-none"
                    maxLength={400}
                    autoFocus
                  />
                ) : (
                  <p className={`text-xs leading-relaxed ${user.profile ? "" : "text-slate-500 italic"}`}>
                    {user.profile || "暂无个人介绍"}
                  </p>
                )}
              </div>
            </div>


            <ManualLinks open={setManual} isDarkMode={isDarkMode} />
            <OnlinePassengers players={onlineUsers} isDarkMode={isDarkMode} className="mt-6" />
          </div>
        ) : (
          <div className="flex flex-col items-center text-center py-10h-fullanimate-fade-in">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-8 border transition-colors shadow-inner text-4xl ${
              isDarkMode ? 'bg-slate-800 border-slate-700 opacity-50' : 'bg-white/40 border-white/50 opacity-30'
            }`}>👤</div>
            <h3 className={`font-bold text-xl mb-10 tracking-tight ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>天境列车访客模式</h3>
            <div className="space-y-3 w-full">
              <button disabled={busy} onClick={() => submitSession({}, "/api/v1/projects/aether/tickets")} className={`w-full py-3.5 rounded-2xl font-bold shadow-xl hover:scale-[1.02] active:scale-95 transition-all cursor-pointer ${
                isDarkMode
                  ? "bg-blue-900/60 text-blue-300 border border-blue-800"
                  : "bg-gradient-to-r from-blue-500 to-cyan-500 text-white"
              }`}>获取临时车票</button>
              <button onClick={() => setTicketModalMode("login")} className={`w-full py-3.5 rounded-2xl font-bold shadow-xl hover:scale-[1.02] active:scale-95 transition-all cursor-pointer ${
                isDarkMode ? 'bg-purple-900/60 text-purple-300 border border-purple-800' : 'bg-purple-600 text-white'
              }`}>出示已有车票</button>
              <button onClick={() => setTicketModalMode("apply")} className={`w-full py-3.5 rounded-2xl font-bold shadow-xl hover:scale-[1.02] active:scale-95 transition-all cursor-pointer ${
                isDarkMode
                  ? "bg-amber-900/50 text-amber-300 border border-amber-700/70"
                  : "bg-gradient-to-r from-amber-500 to-orange-500 text-white"
              }`}>申请永久车票</button>
            </div>
            <ManualLinks open={setManual} isDarkMode={isDarkMode} guest />
          <OnlinePassengers players={onlineUsers} isDarkMode={isDarkMode} className="mt-10 w-full" />
        </div>
         
        )}
      </aside>

      {/* 7. 主内容区 (Room System) */}
      <section className="flex-1 relative p-6 md:p-12 flex flex-col h-screen overflow-hidden">
        <div className="h-12 md:hidden"></div>
        {/* 将内边距从 p-12 稍微收缩到 p-10，腾出垂直空间 */}
        <div className={`flex-1 rounded-[3.5rem] border shadow-inner flex flex-col items-center justify-start text-center p-6 md:p-10 transition-all duration-700 overflow-hidden ${
          isDarkMode ? 'bg-slate-900/20 border-slate-800' : 'bg-white/20 border-white/40 backdrop-blur-sm'
        }`}>
          
          {/* 标题：mb 从 4 降到 2，缩小垂直占用 */}
          <h2 className={`text-5xl md:text-7xl font-black mb-2 uppercase tracking-tighter opacity-10 transition-colors shrink-0 ${isDarkMode ? 'text-white' : 'text-blue-900'}`}>
            <span className="sr-only">虹月台站台列表</span>
            <span
              aria-hidden="true"
              className="block h-[1.1em] w-[6.75em] bg-current"
              style={{ mask: 'url("/aether/lobby-title.svg") left center / contain no-repeat' }}
            />
          </h2>
          
          {/* 房间网格布局容器 */}
          <div className="flex-1 w-full overflow-y-auto overflow-x-hidden custom-scrollbar px-6 pb-12">
            
            <div className="h-8 w-full block shrink-0"></div>

            {/* 关键修改：gap 从 8 降到 4，确保垂直紧凑度 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rooms.map((room) => {
                const isMyRoom = myRoomId === room.roomId;
                return (
                  <div
                    key={room.roomId}
                    onClick={() => {
                      if (isMyRoom) {
                        router.push(`/project/Aether/room/${room.roomId}`);
                        return;
                      }
                      socket?.connected && socket.emit("room-action", {
                        action: "addPlayer",
                        roomId: room.roomId,
                        data: {}
                      });
                    }}
                    /* 核心调整：高度设为 h-48，内边距 p-6，确保 3 行能一屏装下 */
                    className={`group relative p-6 rounded-[2.5rem] border transition-all cursor-pointer hover:scale-[1.01] active:scale-95 h-48 flex flex-col justify-between ${
                      isMyRoom
                        ? (isDarkMode
                            ? 'ring-4 ring-blue-500/50 border-blue-400 bg-blue-500/20 shadow-[0_0_20px_rgba(59,130,246,0.3)]'
                            : 'ring-4 ring-blue-400/30 border-blue-300 bg-blue-100/60 shadow-[0_0_15px_rgba(59,130,246,0.15)]')
                        : (isDarkMode
                            ? 'bg-blue-500/10 border-blue-400/20 hover:bg-blue-500/20 shadow-md'
                            : 'bg-blue-100/40 border-white/60 hover:bg-blue-100/60 shadow-md')
                    } backdrop-blur-md`}
                  >
                    {isMyRoom && (
                      <div className="absolute -top-3 -right-1 bg-blue-600 text-white text-[10px] px-3 py-0.5 rounded-full font-bold shadow-lg animate-bounce z-10">
                        当前所在
                      </div>
                    )}

                    <div className="flex justify-between items-start">
                      <div className="text-left">
                        <h3 className={`text-xl font-bold ${isDarkMode ? 'text-blue-300' : 'text-blue-900'}`}>
                          {room.roomName}
                        </h3>
                        <p className="text-[15px] opacity-60 uppercase tracking-widest mt-0.5">
                          Rule: {room.meta?.name || ("未知规则")}
                        </p>
                      </div>
                      <span className={`px-3 py-0.5 rounded-full text-[9px] font-bold ${
                        room.status === 'WAITING' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                      }`}>
                        {room.status === 'WAITING' ? '等待中' : '进行中'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex -space-x-3">
                        {room.seats.map((seat, i) => (
                          <div key={i} className={`w-9 h-9 rounded-full border-2 ${isDarkMode ? 'border-slate-800' : 'border-white'} overflow-hidden bg-slate-700/30 flex items-center justify-center text-[9px]`}>
                            {seat ? <img src={`/avatar/${seat.avatar}.png`} className="w-full h-full object-cover" alt="avatar" /> : "·"}
                          </div>
                        ))}
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-mono font-bold opacity-60">
                          {room.seats.filter(s => s !== null).length} / {room.seats.length}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 创建房间按钮：同步高度为 h-48 */}
              <div
                onClick={() => {
                  if(!user) return showToast("请先获取车票", "error");
                  socket?.connected && socket.emit("room-action", {
                    action: "create",
                    requestId: crypto.randomUUID(),
                  });
                }}
                className={`flex flex-col items-center justify-center p-6 rounded-[2.5rem] border-2 border-dashed transition-all cursor-pointer hover:border-solid h-48 ${
                  isDarkMode
                  ? 'border-blue-400/20 hover:bg-blue-500/10 text-blue-400/40 hover:text-blue-400'
                  : 'border-blue-200 hover:bg-white/40 text-blue-300 hover:text-blue-500'
                }`}
              >
                <div className="text-4xl mb-2">+</div>
                <span className="text-xs font-bold uppercase tracking-widest">开启新站台</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <style jsx>{`
        .animate-pulse-slow { animation: pulse 4s infinite ease-in-out; }
        @keyframes pulse { 0%, 100% { box-shadow: 0 0 15px rgba(255,255,255,0.2); } 50% { box-shadow: 0 0 40px rgba(59,130,246,0.6); } }
        .animate-fade-in { animation: fadeIn 0.4s ease-out; }
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.98); } to { opacity: 1; transform: scale(1); } }
        .animate-bounce-in { animation: bounceIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275); }
        @keyframes bounceIn { from { opacity: 0; transform: translate(-50%, -40px); } to { opacity: 1; transform: translate(-50%, 0); } }
        
        .cloud { position: absolute; background: #fff; border-radius: 100px; filter: blur(30px); transition: all 1s ease; }
        .cloud.star-style { background: #60a5fa; filter: blur(50px); opacity: 0.3; border-radius: 50%; }
        
        .cloud-1 { width: 300px; height: 100px; top: 15%; left: -300px; animation: drift 30s linear infinite; }
        .cloud-2 { width: 400px; height: 150px; top: 50%; left: -400px; animation: drift 45s linear infinite 5s; }
        .cloud-3 { width: 250px; height: 80px; top: 80%; left: -250px; animation: drift 25s linear infinite 10s; }
        
        @keyframes drift { from { transform: translateX(-10vw); } to { transform: translateX(110vw); } }
        
        .cloud::before, .cloud::after { content: ''; position: absolute; background: inherit; border-radius: inherit; }
        .cloud::before { width: 150px; height: 150px; top: -70px; left: 50px; }
        .cloud::after { width: 200px; height: 200px; top: -100px; left: 120px; }
        @keyframes spin-reverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-spin-reverse { animation: spin-reverse 1.5s linear infinite; }
        /* 4. 新增滚动条样式与边缘淡出 */
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { 
          background: ${isDarkMode ? '#334155' : '#cbd5e1'}; 
          border-radius: 10px; 
        }
        
        .mask-gradient-dark {
          mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
        }
        .mask-gradient-light {
          mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
        }
      `}</style>
      {manual && <ManualDialog key={manual} id={manual} onClose={() => setManual(null)} {...{ isMobile, isDarkMode }} />}
    </main>
    
  );
}
