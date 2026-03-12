import { NetworkInterface, formatBytes } from "@/lib/api"

function formatRate(bps: number | null): string | null {
  if (bps === null) return null
  return `${formatBytes(bps)}/s`
}

export default function NetworkCard({ interfaces }: { interfaces: NetworkInterface[] }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Network</h2>

      {interfaces.length === 0 && (
        <p className="text-sm text-zinc-500">No interfaces found</p>
      )}

      <div className="space-y-3">
        {interfaces.map((iface) => (
          <div key={iface.name}>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">{iface.name}</span>
              {iface.speed_mbps != null && iface.speed_mbps > 0 && (
                <span className="text-xs text-zinc-500">{iface.speed_mbps} Mbps</span>
              )}
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-4 text-xs text-zinc-400">
              <span>↓ {formatRate(iface.recv_rate_bps) ?? formatBytes(iface.bytes_recv)}</span>
              <span>↑ {formatRate(iface.sent_rate_bps) ?? formatBytes(iface.bytes_sent)}</span>
              {iface.recv_rate_bps === null && (
                <span className="col-span-2 text-zinc-600">
                  Total ↓ {formatBytes(iface.bytes_recv)} · ↑ {formatBytes(iface.bytes_sent)}
                </span>
              )}
              {(iface.errors_in > 0 || iface.errors_out > 0) && (
                <span className="text-red-400 col-span-2">
                  Errors in: {iface.errors_in} / out: {iface.errors_out}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
