import RoomClientPage from "./RoomClient";

// 这是一个服务端组件，它只负责接住 URL 里的 roomId
export default async function Page({ params }: { params: Promise<{ roomId: string }> }) {
  const { roomId } = await params;

  // 直接渲染客户端组件，不需要在服务端读 cookie
  return <RoomClientPage roomId={roomId} />;
}