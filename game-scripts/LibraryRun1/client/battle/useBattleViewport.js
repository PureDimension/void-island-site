import React, { useLayoutEffect } from "react";

export function useBattleViewport(rootRef, enabled) {
  useLayoutEffect(() => {
    if (!enabled || !rootRef.current || typeof window === "undefined") {
      return undefined;
    }

    const root = rootRef.current;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      const available = Math.max(400, window.innerHeight - rect.top - 12);
      root.style.setProperty("--library-run-available-height", `${available}px`);
    };

    measure();
    window.addEventListener("resize", measure);
    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(measure);
      resizeObserver.observe(root);
      if (root.parentElement) {
        resizeObserver.observe(root.parentElement);
      }
    }

    return () => {
      window.removeEventListener("resize", measure);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, [enabled, rootRef]);
}
