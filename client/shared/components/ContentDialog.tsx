"use client";

export default function ContentDialog({ title, excerpt, closeLabel, onClose, isMobile, isDarkMode, children }: {
  title?: string;
  excerpt?: string | null;
  closeLabel: string;
  onClose: () => void;
  isMobile?: boolean;
  isDarkMode: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex justify-center items-center px-4 backdrop-blur-sm bg-black/40"
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="relative isolate bg-white rounded shadow-lg"
        style={{ width: isMobile ? "90%" : "700px", height: "calc(100dvh - 140px)", marginTop: "40px",
          marginBottom: "100px", overflow: "hidden", border: "5px solid gray" }}>
        <button onClick={onClose} aria-label={closeLabel} style={{ zIndex: 1 }}
          className={`absolute top-4 right-4 flex items-center justify-center w-8 h-8 rounded-full border-2 ${
            isDarkMode ? "border-white text-white hover:bg-gray-600" : "border-black text-black hover:bg-gray-200"
          } font-bold transition`}>
          X
        </button>
        <div style={{ position: "relative", zIndex: 0, isolation: "isolate" }}
          className={`${isDarkMode ? "bg-black text-white darkTheme-scrollbar" : "bg-white text-black"} p-6 overflow-y-auto h-full`}>
          <div className="mb-6">
            {title && <h1 className="text-3xl font-bold text-center">{title}</h1>}
            {excerpt && <p className={`text-xl italic text-center ${isDarkMode ? "text-gray-400" : "text-gray-600"} mt-2`}>{excerpt}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
