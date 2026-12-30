import type { Settlement as MatchSettlement } from "@/contracts/aether";
export default function Settlement({ winners, ranking }: Pick<MatchSettlement, "winners" | "ranking">) {
  return (
    <section className="w-full max-w-xl max-h-full overflow-auto rounded-[2rem] bg-white/80 p-8 text-center shadow-xl">
      <h2 className="text-2xl font-black text-blue-900">本局结算</h2>
      <p className="my-4 text-lg font-bold text-amber-700">
        {winners.length ? `获胜者 · ${winners.map(player => player.username).join("、")}` : "本局无获胜者"}
      </p>
      {ranking.length > 0 && <>
        <h3 className="mb-3 text-sm font-bold text-slate-600">本局排行榜</h3>
        <ol className="space-y-2 text-left">
          {ranking.map(player => (
            <li key={player.playerId} className="flex items-center gap-3 rounded-xl bg-blue-50 px-4 py-2">
              <span className="w-8 font-bold text-blue-700">{player.rank}</span>
              <img src={`/avatar/${player.avatar}.png`} alt="" className="size-8 rounded-lg" />
              <span className="font-medium text-slate-700">{player.username}</span>
            </li>
          ))}
        </ol>
      </>}
    </section>
  );
}
