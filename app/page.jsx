import { PageLoading as Loading } from "@/client/shared/components/PageTransition";
import { Suspense } from "react";
import HomePage from "@/client/home/HomePage";

export default function Page() {
  return <Suspense fallback={<Loading />}><HomePage /></Suspense>;
}
