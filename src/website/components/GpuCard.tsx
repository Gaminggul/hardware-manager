import { GpuInfo, usageTextColor } from "@/lib/api"
import UsageBar from "./UsageBar"

function mb(v: number) {
  return v >= 1024 ? `${(v / 1024).toFixed(1)} GB` : `${v} MB`
}

export default function GpuCard({ gpu }: { gpu: GpuInfo }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">GPU {gpu.index}</h2>
          <p className="mt-0.5 truncate text-sm font-medium" title={gpu.name}>{gpu.name}</p>
        </div>
        <span className={`text-2xl font-bold tabular-nums ${usageTextColor(gpu.gpu_usage_percent)}`}>
          {gpu.gpu_usage_percent.toFixed(0)}%
        </span>
      </div>

      <UsageBar value={gpu.gpu_usage_percent} label="GPU" />
      <UsageBar value={gpu.vram_percent} label={`VRAM ${mb(gpu.vram_used_mb)} / ${mb(gpu.vram_total_mb)}`} />

      <div className="grid grid-cols-2 gap-x-4 text-xs text-zinc-400">
        {gpu.temperature_c != null && (
          <span>Temp: <span className="text-zinc-200">{gpu.temperature_c.toFixed(0)}°C</span></span>
        )}
        {gpu.power_draw_w != null && gpu.power_limit_w != null && (
          <span>Power: <span className="text-zinc-200">{gpu.power_draw_w.toFixed(0)}W / {gpu.power_limit_w.toFixed(0)}W</span></span>
        )}
        <span>Driver: <span className="text-zinc-200">{gpu.driver_version}</span></span>
      </div>
    </div>
  )
}
