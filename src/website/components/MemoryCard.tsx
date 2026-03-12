import { MemoryInfo, usageTextColor } from "@/lib/api"
import UsageBar from "./UsageBar"

function mb(v: number) {
  return v >= 1024 ? `${(v / 1024).toFixed(1)} GB` : `${v} MB`
}

export default function MemoryCard({ memory }: { memory: MemoryInfo }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Memory</h2>
          <p className="mt-0.5 text-sm font-medium">{mb(memory.used_mb)} / {mb(memory.total_mb)}</p>
        </div>
        <span className={`text-2xl font-bold tabular-nums ${usageTextColor(memory.usage_percent)}`}>
          {memory.usage_percent.toFixed(1)}%
        </span>
      </div>

      <UsageBar value={memory.usage_percent} showValue={false} />

      <div className="space-y-2">
        <div className="text-xs text-zinc-500">Swap</div>
        <UsageBar value={memory.swap_percent} label={`${mb(memory.swap_used_mb)} / ${mb(memory.swap_total_mb)}`} />
      </div>

      <div className="grid grid-cols-2 gap-x-4 text-xs text-zinc-400">
        <span>Available: <span className="text-zinc-200">{mb(memory.available_mb)}</span></span>
        <span>Swap: <span className="text-zinc-200">{memory.swap_percent.toFixed(1)}%</span></span>
      </div>
    </div>
  )
}
