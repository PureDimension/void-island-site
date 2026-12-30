"use client";

import { createContext, useCallback, useContext, useState } from "react";

const SiteMusicContext = createContext<{ suspended: boolean; suspend: () => () => void } | null>(null);

export function SiteMusicProvider({ children }: { children: React.ReactNode }) {
  const [leases, setLeases] = useState(0);
  const suspend = useCallback(() => {
    setLeases(count => count + 1);
    return () => setLeases(count => count - 1);
  }, []);
  return <SiteMusicContext.Provider value={{ suspended: leases > 0, suspend }}>{children}</SiteMusicContext.Provider>;
}

export function useSiteMusic() {
  return useContext(SiteMusicContext)!;
}
