import { PageLoading as Loading } from "@/client/shared/components/PageTransition";
import { Suspense } from "react";
import BlogPage from "@/client/blog/BlogPage";

export default function Page() {
  return <Suspense fallback={<Loading />}><BlogPage /></Suspense>;
}
