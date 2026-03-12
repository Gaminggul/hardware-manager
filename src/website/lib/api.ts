export interface AgentPublic {
  id: string
  name: string
}

export async function fetchAgents(): Promise<AgentPublic[]> {
  const res = await fetch("/api/agents")
  if (!res.ok) throw new Error("Failed to load agent list")
  return res.json()
}

// ── Types (mirror Python Pydantic models) ─────────────────────────────────────

export interface CpuInfo {
  model: string
  physical_cores: number
  logical_cores: number
  max_freq_mhz: number | null
  current_freq_mhz: number | null
  usage_percent: number
  usage_per_core: number[]
  load_avg_1m: number
  load_avg_5m: number
  load_avg_15m: number
}

export interface MemoryInfo {
  total_mb: number
  available_mb: number
  used_mb: number
  usage_percent: number
  swap_total_mb: number
  swap_used_mb: number
  swap_percent: number
}

export interface DiskPartition {
  device: string
  mountpoint: string
  fstype: string
  total_gb: number
  used_gb: number
  free_gb: number
  usage_percent: number
}

export interface NetworkInterface {
  name: string
  bytes_sent: number
  bytes_recv: number
  packets_sent: number
  packets_recv: number
  errors_in: number
  errors_out: number
  speed_mbps: number | null
  recv_rate_bps: number | null
  sent_rate_bps: number | null
}

export interface GpuInfo {
  index: number
  name: string
  driver_version: string
  vram_total_mb: number
  vram_used_mb: number
  vram_free_mb: number
  vram_percent: number
  gpu_usage_percent: number
  temperature_c: number | null
  power_draw_w: number | null
  power_limit_w: number | null
}

export interface ServiceInfo {
  name: string
  status: string
  sub_status: string
  enabled: boolean
}

export interface TemperatureEntry {
  label: string
  current_c: number
  high_c: number | null
  critical_c: number | null
}

export interface ProcessInfo {
  pid: number
  name: string
  username: string
  status: string
  cpu_percent: number
  memory_mb: number
}

export interface SystemSnapshot {
  hostname: string
  uptime_seconds: number
  cpu: CpuInfo
  memory: MemoryInfo
  disks: DiskPartition[]
  network: NetworkInterface[]
  gpus: GpuInfo[]
  temperatures: TemperatureEntry[]
  top_processes: ProcessInfo[]
  services: ServiceInfo[]
}

// ── Fetcher ───────────────────────────────────────────────────────────────────

export async function fetchSnapshot(agentId: string): Promise<SystemSnapshot> {
  const res = await fetch(`/api/agents/${agentId}/snapshot`, { cache: "no-store" })
  if (!res.ok) throw new Error(`Agent responded with ${res.status}`)
  return res.json()
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function formatBytes(bytes: number): string {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(1)} TB`
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1)} KB`
  return `${bytes} B`
}

export function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const parts = []
  if (d > 0) parts.push(`${d}d`)
  if (h > 0) parts.push(`${h}h`)
  parts.push(`${m}m`)
  return parts.join(" ")
}

export function usageColor(pct: number): string {
  if (pct >= 90) return "bg-red-500"
  if (pct >= 70) return "bg-amber-500"
  return "bg-emerald-500"
}

export function usageTextColor(pct: number): string {
  if (pct >= 90) return "text-red-400"
  if (pct >= 70) return "text-amber-400"
  return "text-emerald-400"
}
