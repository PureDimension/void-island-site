"use client";

/**
 * 主站顶部薄型标题横幅：细装饰线 + 清晰现代字体主标题（始终展示「空岛档案馆」与统一副标）。
 */
export default function TouhouHeader() {
  return (
    <header className="w-full max-w-[540px] px-4 mt-5 sm:mt-0 mb-2 flex flex-col items-center select-none text-center">
      {/* 上层极细饰线与符卡式英文副标 */}
      <div className="flex items-center justify-center gap-2.5 w-full">
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[84px] bg-gradient-to-r from-transparent via-white/75 to-white"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5 text-amber-200 shrink-0"
        >
          <path
            d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
            fill="currentColor"
          />
        </svg>
        <span
          className="text-[11px] sm:text-xs font-semibold tracking-[0.34em] uppercase text-white/90"
          style={{ textShadow: "0 1px 6px rgba(0,0,0,0.65)" }}
        >
          VOID ISLAND
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5 text-amber-200 shrink-0"
        >
          <path
            d="M8 1 L9.6 6.4 L15 8 L9.6 9.6 L8 15 L6.4 9.6 L1 8 L6.4 6.4 Z"
            fill="currentColor"
          />
        </svg>
        <span
          aria-hidden="true"
          className="h-px flex-1 max-w-[84px] bg-gradient-to-l from-transparent via-white/75 to-white"
        />
      </div>

      {/* 主标题：始终显示「空岛档案馆」 */}
      <h1 className="mt-1 text-2xl sm:text-[28px]">
        <span className="sr-only">空岛档案馆</span>
        <span
          aria-hidden="true"
          className="block h-[1.2em] w-[6.1em] bg-contain bg-center bg-no-repeat"
          style={{
            backgroundImage: 'url("/home/labels/archive-title.svg")',
            filter: "drop-shadow(0 2px 5px rgba(0,0,0,0.72))",
          }}
        />
      </h1>

      {/* 下层花点装饰细线 */}
      <div className="mt-1 flex items-center justify-center gap-2 text-[10.5px] font-medium tracking-[0.26em] text-white/95">
        <span className="w-10 h-px bg-white/70" aria-hidden="true" />
        <span
          style={{
            textShadow: "0 1px 2px rgba(10,14,22,0.92), 0 2px 10px rgba(10,14,22,0.75)",
          }}
        >
          花点期 · BLOSSOM ARCHIPELAGO
        </span>
        <span className="w-10 h-px bg-white/70" aria-hidden="true" />
      </div>
    </header>
  );
}
