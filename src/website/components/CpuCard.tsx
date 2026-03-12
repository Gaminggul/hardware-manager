import { CpuInfo, usageTextColor } from "@/lib/api"
import UsageBar from "./UsageBar"

export default function CpuCard({ cpu }: { cpu: CpuInfo }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">CPU</h2>
          <p className="mt-0.5 truncate text-sm font-medium" title={cpu.model}>{cpu.model}</p>
        </div>
        <span className={`text-2xl font-bold tabular-nums ${usageTextColor(cpu.usage_percent)}`}>
          {cpu.usage_percent.toFixed(1)}%
        </span>
      </div>

      <UsageBar value={cpu.usage_percent} showValue={false} />

      {/* Per-core grid */}
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${Math.min(cpu.usage_per_core.length, 8)}, 1fr)` }}>
        {cpu.usage_per_core.map((v, i) => (
          <UsageBar key={i} value={v} showValue={false} />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-zinc-400">
        <span>{cpu.physical_cores}C / {cpu.logical_cores}T</span>
        {cpu.current_freq_mhz && (
          <span className="text-right">{(cpu.current_freq_mhz / 1000).toFixed(2)} GHz</span>
        )}
        <span>Load 1m: <span className="text-zinc-200">{cpu.load_avg_1m}</span></span>
        <span>Load 5m: <span className="text-zinc-200">{cpu.load_avg_5m}</span></span>
        <span>Load 15m: <span className="text-zinc-200">{cpu.load_avg_15m}</span></span>
      </div>
    </div>
  )
}
