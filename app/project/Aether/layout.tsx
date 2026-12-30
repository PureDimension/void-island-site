import { TrainConnection } from "@/client/project/Aether/connection";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <TrainConnection>{children}</TrainConnection>;
}
