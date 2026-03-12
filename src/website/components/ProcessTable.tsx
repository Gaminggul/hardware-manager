import { ProcessInfo } from "@/lib/api"

function cpuColor(pct: number): string {
  if (pct >= 50) return "text-red-400"
  if (pct >= 20) return "text-amber-400"
  return "text-zinc-300"
}

export default function ProcessTable({ processes }: { processes: ProcessInfo[] }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Top Processes</h2>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 border-b border-zinc-800">
              <th className="pb-2 pr-4 font-medium">PID</th>
              <th className="pb-2 pr-4 font-medium">Name</th>
              <th className="pb-2 pr-4 font-medium">User</th>
              <th className="pb-2 pr-4 font-medium">Status</th>
              <th className="pb-2 pr-4 font-medium text-right">CPU %</th>
              <th className="pb-2 font-medium text-right">RAM (MB)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {processes.map((p) => (
              <tr key={p.pid} className="hover:bg-zinc-800/30 transition-colors">
                <td className="py-1.5 pr-4 text-zinc-500 tabular-nums">{p.pid}</td>
                <td className="py-1.5 pr-4 font-medium max-w-[180px] truncate" title={p.name}>{p.name}</td>
                <td className="py-1.5 pr-4 text-zinc-400">{p.username}</td>
                <td className="py-1.5 pr-4">
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                    p.status === "running"
                      ? "bg-emerald-500/10 text-emerald-400"
                      : "bg-zinc-700/50 text-zinc-400"
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td className={`py-1.5 pr-4 text-right tabular-nums font-medium ${cpuColor(p.cpu_percent)}`}>
                  {p.cpu_percent.toFixed(1)}%
                </td>
                <td className="py-1.5 text-right tabular-nums text-zinc-300">
                  {p.memory_mb.toFixed(0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
