import { useEffect, useRef, useState } from "react";
import type { GameViewProps } from "../../../contracts/aether";

export function useActionPresentation<State>(serverState: State, sendAction: GameViewProps["onAction"]) {
  const [presentation, setPresentation] = useState<{ action: string; snapshot: State } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function submit(action: string, data?: Record<string, unknown>, duration = 0) {
    if (timer.current !== null || sendAction(action, data) === false) return false;

    if (duration > 0) {
      // Keep the old board on screen while the server applies the submitted move.
      setPresentation({ action, snapshot: serverState });
      timer.current = setTimeout(() => {
        timer.current = null;
        setPresentation(null);
      }, duration);
    }
    return true;
  }

  return {
    state: presentation?.snapshot ?? serverState,
    animatedAction: presentation?.action,
    submit,
  };
}
