"use client"

import { useState } from "react"
import { ServiceInfo } from "@/lib/api"

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-500/10 text-emerald-400",
  inactive: "bg-zinc-700/50 text-zinc-400",
  failed: "bg-red-500/10 text-red-400",
}

function statusStyle(status: string): string {
  return STATUS_STYLES[status] ?? "bg-zinc-700/50 text-zinc-400"
}

type Filter = "all" | "active" | "failed" | "inactive"

export default function ServiceTable({ services }: { services: ServiceInfo[] }) {
  const [filter, setFilter] = useState<Filter>("all")
  const [search, setSearch] = useState("")

  const visible = services.filter((s) => {
    if (filter !== "all" && s.status !== filter) return false
    if (search && !s.name.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-500">Services</h2>

        <div className="flex flex-wrap items-center gap-2">
          {(["all", "active", "failed", "inactive"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                filter === f
                  ? "bg-zinc-700 border-zinc-600 text-zinc-100"
                  : "border-zinc-800 text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {f}
            </button>
          ))}
          <input
            type="text"
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="text-xs bg-zinc-800 border border-zinc-700 rounded-md px-2.5 py-1 text-zinc-300 placeholder-zinc-600 outline-none focus:border-zinc-500 w-36"
          />
        </div>
      </div>

      <div className="overflow-x-auto scrollbar-thin">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-zinc-500 border-b border-zinc-800">
              <th className="pb-2 pr-4 font-medium">Name</th>
              <th className="pb-2 pr-4 font-medium">Status</th>
              <th className="pb-2 pr-4 font-medium">Sub-status</th>
              <th className="pb-2 font-medium">Enabled</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {visible.map((s) => (
              <tr key={s.name} className="hover:bg-zinc-800/30 transition-colors">
                <td className="py-1.5 pr-4 font-mono text-xs text-zinc-300">{s.name}</td>
                <td className="py-1.5 pr-4">
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${statusStyle(s.status)}`}>
                    {s.status}
                  </span>
                </td>
                <td className="py-1.5 pr-4 text-zinc-400 text-xs">{s.sub_status}</td>
                <td className="py-1.5">
                  <span className={`text-xs font-medium ${s.enabled ? "text-emerald-400" : "text-zinc-500"}`}>
                    {s.enabled ? "yes" : "no"}
                  </span>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={4} className="py-4 text-center text-zinc-600 text-xs">No services match</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
