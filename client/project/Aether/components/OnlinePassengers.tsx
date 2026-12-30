import type { LobbySnapshot } from "@/contracts/aether";
export default function OnlinePassengers({ players, isDarkMode, className }: { players: LobbySnapshot["players"]; isDarkMode: boolean; className: string }) {
  return <div className={`${className} flex-1 flex flex-col min-h-0 overflow-hidden`}>
    <div className="flex items-center justify-between mb-3">
      <p className="text-[10px] text-slate-500 uppercase tracking-widest flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
        列车乘员数 ({players.length})
      </p>
    </div>
    <div className={`flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2 pb-[100px] ${
      isDarkMode ? "mask-gradient-dark" : "mask-gradient-light"
    }`}>
      {players.map(player => (
        <div key={player.playerId} className={`flex items-center space-x-3 p-2 rounded-xl transition-all ${
          isDarkMode ? "hover:bg-slate-800/50" : "hover:bg-white/60"
        }`}>
          <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
            <img src={`/avatar/${player.avatar}.png`} alt="" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-medium truncate ${isDarkMode ? "text-blue-300" : "text-blue-600"}`}>
              {player.username}
            </p>
            <p className="truncate text-[10px] opacity-60">
              {player.roomId ? `在 ${player.roomId} 号站台` : "在大厅"}
            </p>
          </div>
        </div>
      ))}
    </div>
  </div>;
}
