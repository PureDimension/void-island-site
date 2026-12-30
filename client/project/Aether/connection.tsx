"use client";
import type { Socket } from "socket.io-client";
import type { Viewer } from "@/contracts/aether";
import type { Credentials } from "@/client/api/session";


import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { aetherSession } from "@/client/api/session";

const TrainContext = createContext<{
  socket: Socket | null;
  user: Viewer | null;
  authChecked: boolean;
  logout: () => void;
  signIn: typeof aetherSession.change;
} | null>(null);
const logoutKey = "aetherPendingLogout";

function sessionOperation<T>(operation: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request("aether-session", operation) : operation();
}

async function finishLogout() {
  if (!localStorage.getItem(logoutKey)) return;
  await aetherSession.change();
  localStorage.removeItem(logoutKey);
}

export function TrainConnection({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [user, setUser] = useState<Viewer | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [generation, setGeneration] = useState(0);

  const syncSession = useCallback(() => {
    setSocket(null);
    setUser(null);
    setAuthChecked(false);
    setGeneration(value => value + 1);
  }, []);

  useEffect(() => {
    function sessionChanged(event: StorageEvent) {
      if (event.key === logoutKey) syncSession();
    }
    const unsubscribe = aetherSession.onChange(syncSession);
    window.addEventListener("storage", sessionChanged);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", sessionChanged);
    };
  }, [syncSession]);

  useEffect(() => {
    if (localStorage.getItem(logoutKey)) {
      setAuthChecked(true);
      let stopped = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      async function retry() {
        try {
          await sessionOperation(finishLogout);
          if (!stopped) syncSession();
        } catch {
          if (!stopped) timer = setTimeout(retry, 2000);
        }
      }
      retry();
      return () => { stopped = true; clearTimeout(timer); };
    }

    const connection = io({ transports: ["websocket"], autoConnect: false, forceNew: true });
    connection.on("auth-success", passenger => { setUser(passenger); setAuthChecked(true); });
    connection.on("auth-none", () => { setUser(null); setAuthChecked(true); });
    connection.on("connect_error", () => setAuthChecked(true));
    connection.on("update-success", ({ field, value }) => {
      setUser(current => current && { ...current, [field]: value });
    });
    connection.on("session-active", () => aetherSession.syncExpiry().catch(() => {}));
    connection.on("disconnect", reason => {
      if (reason === "io server disconnect") connection.connect();
    });
    setSocket(connection);
    connection.connect();
    return () => {
      connection.removeAllListeners();
      connection.disconnect();
    };
  }, [generation, syncSession]);

  function logout() {
    localStorage.setItem(logoutKey, "pending");
    syncSession();
    setAuthChecked(true);
  }

  async function signIn(credentials?: Credentials | Record<string, never>, url?: string) {
    const result = await sessionOperation(async () => {
      await finishLogout();
      return aetherSession.change(credentials, url);
    });
    syncSession();
    return result;
  }

  return <TrainContext.Provider value={{ socket, user, authChecked, logout, signIn }}>{children}</TrainContext.Provider>;
}

export function useTrain() {
  return useContext(TrainContext)!;
}
