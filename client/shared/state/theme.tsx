"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

const ThemeContext = createContext<{ isDarkMode: boolean; toggleTheme: () => void } | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDarkMode, setIsDarkMode] = useState(false);

  // 页面初始化时从 localStorage 读取用户设置（如果有）
  useEffect(() => {
    const stored = localStorage.getItem("isDarkMode");
    if (stored !== null) {
      setIsDarkMode(stored === "true");
    }
  }, []);

  // 当主题变化时同步到 localStorage
  useEffect(() => {
    localStorage.setItem("isDarkMode", String(isDarkMode));
  }, [isDarkMode]);

  // 提供切换函数
  function toggleTheme() {
    setIsDarkMode((prev) => !prev);
  }

  return (
    <ThemeContext.Provider value={{ isDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// 自定义 Hook 方便调用
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
