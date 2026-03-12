import { TemperatureEntry } from "@/lib/api"

function tempColor(current: number, critical: number | null, high: number | null): string {
  if (critical && current >= critical) return "text-red-400"
  if (high && current >= high) return "text-amber-400"
  return "text-emerald-400"
}

export default function TemperatureCard({ temperatures }: { temperatures: TemperatureEntry[] }) {
  if (temperatures.length === 0) return null

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Temperatures</h2>

      <div className="space-y-1.5">
        {temperatures.map((t, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-zinc-400 truncate mr-4 max-w-[65%]" title={t.label}>{t.label}</span>
            <span className={`font-medium tabular-nums ${tempColor(t.current_c, t.critical_c, t.high_c)}`}>
              {t.current_c.toFixed(0)}°C
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
