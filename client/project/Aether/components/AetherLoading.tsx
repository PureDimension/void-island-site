"use client";
import { PageLoading } from "@/client/shared/components/PageTransition";
import { useTheme } from "@/client/shared/state/theme";

export default function AetherLoading() {
  return <PageLoading><AetherAnimation /></PageLoading>;
}

function AetherAnimation() {
  const { isDarkMode } = useTheme();
    return (
      <main className={`fixed inset-0 z-[200] flex flex-col items-center justify-center transition-colors duration-1000 ${
        isDarkMode ? "bg-[#0f172a]" : "bg-[#f0f9ff]"
      }`}>
        {/* 背景装饰：流动的光影 */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-30">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] animate-pulse-slow" />
        </div>

        <div className="relative flex flex-col items-center">
          {/* 动态加载环 */}
          <div className="relative w-24 h-24 mb-10">
            <div className={`absolute inset-0 rounded-full border-2 border-t-transparent animate-spin ${
              isDarkMode ? 'border-blue-400/30 border-t-blue-400' : 'border-blue-200 border-t-blue-600'
            }`} />
            <div className={`absolute inset-4 rounded-full border-2 border-b-transparent animate-spin-reverse opacity-50 ${
              isDarkMode ? 'border-purple-400/30 border-t-purple-400' : 'border-purple-200 border-t-purple-600'
            }`} />
            <div className="absolute inset-0 flex items-center justify-center text-2xl">🌙</div>
          </div>

          {/* 提示文案 */}
          <div className="text-center space-y-3">
            <h2 className={`text-xl font-bold tracking-[0.2em] transition-colors ${
              isDarkMode ? 'text-blue-100' : 'text-blue-900'
            }`}>
              正在接入虹月台
            </h2>
            <div className="flex flex-col items-center space-y-1">
              <p className={`text-[11px] uppercase tracking-widest opacity-60 font-medium ${
                isDarkMode ? 'text-blue-300' : 'text-blue-600'
              }`}>
                Current system is loading slowly
              </p>
              <p className={`text-[10px] opacity-40 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                当前系统加载较慢，可能需要等待数秒
              </p>
            </div>
          </div>
        </div>

        {/* 底部装饰：版本与权限 */}
        <div className="absolute bottom-12 text-[9px] font-mono tracking-widest opacity-20 uppercase">
          Aether Rail System • Initializing Core
        </div>
      </main>
    );
}
