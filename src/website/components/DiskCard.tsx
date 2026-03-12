import { DiskPartition } from "@/lib/api"
import UsageBar from "./UsageBar"

export default function DiskCard({ disks }: { disks: DiskPartition[] }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-4">
      <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Disks</h2>

      {disks.length === 0 && (
        <p className="text-sm text-zinc-500">No partitions found</p>
      )}

      <div className="space-y-4">
        {disks.map((disk) => (
          <div key={disk.mountpoint} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="min-w-0">
                <span className="font-medium truncate block">{disk.mountpoint}</span>
                <span className="text-xs text-zinc-500">{disk.device} · {disk.fstype}</span>
              </div>
              <span className="text-xs text-zinc-400 ml-4 shrink-0">
                {disk.used_gb.toFixed(1)} / {disk.total_gb.toFixed(1)} GB
              </span>
            </div>
            <UsageBar value={disk.usage_percent} showValue={false} />
          </div>
        ))}
      </div>
    </div>
  )
}
