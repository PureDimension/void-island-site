"use client";
import { PageLoading } from "./PageTransition";
import styles from "./LoadingReveal.module.css";

export default function LoadStatus({ loading, error, retry, variant = "page", loadingComponent }: {
  loading?: boolean; error?: string | null; retry?: () => void; variant?: "page" | "inline"; loadingComponent?: React.ReactNode;
}) {
  if (error) return <div role="alert" className="p-6 text-center"><p>{error}</p><button className="underline mt-2" onClick={retry}>重试</button></div>;
  if (loading) return variant === "page"
    ? <PageLoading>{loadingComponent}</PageLoading>
    : <p role="status" className={`${styles.reveal} py-2 text-sm opacity-70`}>正在加载…</p>;
  return null;
}
