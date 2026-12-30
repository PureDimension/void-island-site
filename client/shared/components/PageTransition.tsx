"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { flushSync } from "react-dom";
import Loading from "./Loading";
import styles from "./PageTransition.module.css";

type NavigateOptions = { scroll?: boolean };
type Transition = {
  phase: "idle" | "entering" | "holding" | "waiting" | "leaving";
  target: string | null;
  component: React.ReactNode;
  opacity?: number;
  duration?: number;
};
type Snapshot = {
  timer: ReturnType<typeof setTimeout> | undefined;
  resolve: (() => void) | null;
  view: ViewTransition | null;
  done: boolean;
  finish: (ready: boolean) => void;
};
const TransitionContext = createContext<{
  register: (component: React.ReactNode, show: boolean) => () => void;
  navigate: (href: string, options: NavigateOptions) => void;
} | null>(null);
const enterDuration = 150;
const exitDuration = 200;
const idleTransition: Transition = { phase: "idle", target: null, component: null };

export default function PageTransition({ children, loadingComponent = <Loading /> }: { children: React.ReactNode; loadingComponent?: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const blockers = useRef(new Set());
  const overlay = useRef<HTMLDivElement>(null);
  const snapshot = useRef<Snapshot | null>(null);
  const [revision, setRevision] = useState(0);
  const [transition, setTransition] = useState<Transition>({ phase: "waiting", target: null, component: null });

  const register = useCallback((component: React.ReactNode, show: boolean) => {
    const token = {};
    blockers.current.add(token);
    if (show) setTransition(current => ({
      ...current,
      phase: current.phase === "idle" || current.phase === "leaving" ? "waiting" : current.phase,
      component: component ?? current.component,
    }));
    setRevision(value => value + 1);
    return () => {
      blockers.current.delete(token);
      setRevision(value => value + 1);
    };
  }, []);

  const navigate = useCallback((href: string, options: NavigateOptions) => {
    const target = new URL(href, window.location.href).pathname;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reducedMotion) {
      setTransition({ phase: "entering", target, component: null });
      router.push(href, options);
      return;
    }
    snapshot.current?.finish(false);
    const job: Snapshot = { timer: undefined, resolve: null, view: null, done: false, finish(ready) {
      if (job.done) return;
      job.done = true;
      clearTimeout(job.timer);
      if (snapshot.current === job) {
        snapshot.current = null;
        flushSync(() => setTransition(current => ready ? idleTransition : { ...current, phase: "waiting" }));
      }
      job.resolve?.();
    } };
    snapshot.current = job;
    job.view = document.startViewTransition(() => new Promise<void>(resolve => {
      job.resolve = resolve;
      if (job.done) { resolve(); return; }
      flushSync(() => setTransition({ phase: "holding", target, component: null }));
      router.push(href, options);
      // A bounded snapshot wait keeps slow requests responsive and reveals the replaceable loader.
      job.timer = setTimeout(() => job.finish(false), 200);
    }));
    job.view.ready.catch(() => job.finish(false));
    job.view.finished.catch(() => job.finish(false));
  }, [router]);

  useEffect(() => () => {
    const job = snapshot.current;
    snapshot.current = null;
    if (job) { clearTimeout(job.timer); job.done = true; job.resolve?.(); job.view?.skipTransition(); }
  }, []);

  useEffect(() => {
    if (transition.phase !== "entering") return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : enterDuration;
    const timer = setTimeout(() => setTransition(current => ({ ...current, phase: "waiting" })), duration);
    return () => clearTimeout(timer);
  }, [transition.phase]);
  useEffect(() => {
    if (!["holding", "entering", "waiting"].includes(transition.phase) || blockers.current.size ||
        (transition.target && transition.target !== pathname)) return;
    // A task lets nested loaders register and also runs while snapshots suspend animation frames.
    const timer = setTimeout(() => {
      if (blockers.current.size) return;
      if (transition.phase === "holding") {
        snapshot.current?.finish(true);
        return;
      }
      const opacity = Number(getComputedStyle(overlay.current!).opacity);
      const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : exitDuration * opacity;
      setTransition(current => ({ ...current, phase: "leaving", opacity, duration }));
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname, transition, revision]);
  useEffect(() => {
    if (transition.phase !== "leaving") return;
    const timer = setTimeout(() => setTransition(idleTransition), transition.duration);
    return () => clearTimeout(timer);
  }, [transition]);

  const active = transition.phase !== "idle";
  return (
    <TransitionContext.Provider value={{ register, navigate }}>
      <div inert={active ? true : undefined} aria-busy={active}>{children}</div>
      {active && transition.phase !== "holding" && <div ref={overlay} style={{ "--exit-opacity": transition.opacity, "--exit-duration": `${transition.duration ?? exitDuration}ms` }} className={`${styles.overlay} ${styles[transition.phase]}`} data-page-transition="">
        {transition.component ?? loadingComponent}
      </div>}
    </TransitionContext.Provider>
  );
}

function useLoadingRegistration(loading: boolean, component?: React.ReactNode, show = false) {
  const context = useContext(TransitionContext);
  const register = context?.register;
  useLayoutEffect(() => {
    if (loading && register) return register(component, show);
  }, [loading, register, component, show]);
  return Boolean(context);
}

export function usePageLoading(loading: boolean) {
  useLoadingRegistration(loading);
}

export function PageLoading({ children }: { children?: React.ReactNode }) {
  const managed = useLoadingRegistration(true, children, true);
  return managed ? null : children ?? <Loading />;
}

export function TransitionLink({ onClick, href, scroll, replace, ...props }: React.ComponentProps<typeof Link>) {
  const context = useContext(TransitionContext);
  return <Link {...props} href={href} scroll={scroll} replace={replace} onClick={event => {
    onClick?.(event);
    if (!context || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || props.download || (props.target && props.target !== "_self") || replace) return;
    const target = event.currentTarget.getAttribute("href");
    if (!target) return;
    const url = new URL(target, document.baseURI);
    if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
    event.preventDefault();
    context.navigate(url.pathname + url.search + url.hash, { scroll });
  }} />;
}
