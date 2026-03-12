"use client"

import { useState } from "react"
import useSWR from "swr"
import { fetchSnapshot, fetchAgents, formatUptime } from "@/lib/api"
import CpuCard from "@/components/CpuCard"
import MemoryCard from "@/components/MemoryCard"
import GpuCard from "@/components/GpuCard"
import DiskCard from "@/components/DiskCard"
import NetworkCard from "@/components/NetworkCard"
import TemperatureCard from "@/components/TemperatureCard"
import ProcessTable from "@/components/ProcessTable"
import ServiceTable from "@/components/ServiceTable"

const REFRESH_MS = 5_000

export default function Dashboard() {
  const { data: agents } = useSWR("agents", fetchAgents, {
    revalidateOnFocus: false,
  })

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const activeId = selectedId ?? agents?.[0]?.id ?? null

  const { data, error, isLoading } = useSWR(
    activeId ? ["snapshot", activeId] : null,
    ([, id]: [string, string]) => fetchSnapshot(id),
    { refreshInterval: REFRESH_MS, revalidateOnFocus: false, keepPreviousData: true },
  )

  return (
    <div className="mx-auto max-w-screen-2xl px-4 py-6 space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            {data?.hostname ?? "Hardware Manager"}
          </h1>
          {data && (
            <p className="text-sm text-zinc-400">
              Uptime: {formatUptime(data.uptime_seconds)}
            </p>
          )}
        </div>

        {/* Server tabs */}
        {agents && agents.length > 0 && (
          <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 p-1">
            {agents.map((agent) => (
              <button
                key={agent.id}
                onClick={() => setSelectedId(agent.id)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeId === agent.id
                    ? "bg-zinc-700 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {agent.name}
              </button>
            ))}
          </div>
        )}

        <span className="text-xs text-zinc-500">
          Refreshing every {REFRESH_MS / 1000}s
        </span>
      </header>

      {/* Loading — only on first load (no data yet) */}
      {isLoading && !data && (
        <div className="flex h-64 items-center justify-center">
          <p className="text-zinc-400 animate-pulse">Connecting to agent…</p>
        </div>
      )}

      {/* Error */}
      {!isLoading && !data && (error || activeId) && (
        <div className="flex h-64 items-center justify-center">
          <div className="rounded-xl border border-red-800 bg-red-950/40 p-6 text-center">
            <p className="text-red-400 font-medium">Could not reach agent</p>
            <p className="mt-1 text-sm text-zinc-400">
              Check that the agent on{" "}
              <span className="font-mono text-zinc-300">
                {agents?.find((a) => a.id === activeId)?.name ?? activeId}
              </span>{" "}
              is running.
            </p>
          </div>
        </div>
      )}

      {/* Dashboard */}
      {data && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <CpuCard cpu={data.cpu} />
            <MemoryCard memory={data.memory} />
            {data.gpus.length > 0 ? (
              data.gpus.map((gpu) => <GpuCard key={gpu.index} gpu={gpu} />)
            ) : (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 flex items-center justify-center text-zinc-600 text-sm p-4">
                No GPU detected
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <DiskCard disks={data.disks} />
            <div className="space-y-4">
              <TemperatureCard temperatures={data.temperatures} />
              <NetworkCard interfaces={data.network} />
            </div>
          </div>

          <ProcessTable processes={data.top_processes} />
          <ServiceTable services={data.services} />
        </>
      )}
    </div>
  )
}
