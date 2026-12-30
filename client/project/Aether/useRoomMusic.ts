import { useCallback, useMemo, useRef } from "react";
import type { GameMusicControl } from "@/contracts/aether";
import { useSiteMusic } from "@/client/shared/state/siteMusic";

export function useRoomMusic(): GameMusicControl {
  const { suspend } = useSiteMusic();
  const action = useRef<(() => void) | null>(null);
  const register = useCallback((operation: () => void) => {
    action.current = operation;
    const resume = suspend();
    return () => {
      if (action.current === operation) action.current = null;
      resume();
    };
  }, [suspend]);
  const run = useCallback(() => action.current?.(), []);
  return useMemo(() => ({ register, run }), [register, run]);
}
