import asyncio
import os
import socket
import subprocess
import threading
import time
from contextlib import asynccontextmanager

import psutil
import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

API_KEY = os.environ.get("AGENT_API_KEY", "")
PORT = int(os.environ.get("AGENT_PORT", "33333"))
CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "*").split(",")]

# Optional NVIDIA GPU support
pynvml = None
NVML_AVAILABLE = False
try:
    import pynvml as _pynvml
    _pynvml.nvmlInit()
    pynvml = _pynvml
    NVML_AVAILABLE = True
except Exception:
    pass


# ── Models ────────────────────────────────────────────────────────────────────

class CpuInfo(BaseModel):
    model: str
    physical_cores: int
    logical_cores: int
    max_freq_mhz: float | None
    current_freq_mhz: float | None
    usage_percent: float
    usage_per_core: list[float]
    load_avg_1m: float
    load_avg_5m: float
    load_avg_15m: float


class MemoryInfo(BaseModel):
    total_mb: int
    available_mb: int
    used_mb: int
    usage_percent: float
    swap_total_mb: int
    swap_used_mb: int
    swap_percent: float


class DiskPartition(BaseModel):
    device: str
    mountpoint: str
    fstype: str
    total_gb: float
    used_gb: float
    free_gb: float
    usage_percent: float


class NetworkInterface(BaseModel):
    name: str
    bytes_sent: int
    bytes_recv: int
    packets_sent: int
    packets_recv: int
    errors_in: int
    errors_out: int
    speed_mbps: int | None
    recv_rate_bps: float | None
    sent_rate_bps: float | None


class GpuInfo(BaseModel):
    index: int
    name: str
    driver_version: str
    vram_total_mb: int
    vram_used_mb: int
    vram_free_mb: int
    vram_percent: float
    gpu_usage_percent: float
    temperature_c: float | None
    power_draw_w: float | None
    power_limit_w: float | None


class ServiceInfo(BaseModel):
    name: str
    status: str       # active, inactive, failed, ...
    sub_status: str   # running, dead, exited, ...
    enabled: bool


class TemperatureEntry(BaseModel):
    label: str
    current_c: float
    high_c: float | None
    critical_c: float | None


class ProcessInfo(BaseModel):
    pid: int
    name: str
    username: str
    status: str
    cpu_percent: float
    memory_mb: float


class SystemSnapshot(BaseModel):
    hostname: str
    uptime_seconds: int
    cpu: CpuInfo
    memory: MemoryInfo
    disks: list[DiskPartition]
    network: list[NetworkInterface]
    gpus: list[GpuInfo]
    temperatures: list[TemperatureEntry]
    top_processes: list[ProcessInfo]
    services: list[ServiceInfo]


# ── Collectors ────────────────────────────────────────────────────────────────

def collect_cpu() -> CpuInfo:
    freq = psutil.cpu_freq()
    load = psutil.getloadavg()
    return CpuInfo(
        model=_cpu_model_name(),
        physical_cores=psutil.cpu_count(logical=False) or 0,
        logical_cores=psutil.cpu_count(logical=True) or 0,
        max_freq_mhz=freq.max if freq else None,
        current_freq_mhz=freq.current if freq else None,
        usage_percent=psutil.cpu_percent(interval=None),
        usage_per_core=psutil.cpu_percent(interval=None, percpu=True),
        load_avg_1m=round(load[0], 2),
        load_avg_5m=round(load[1], 2),
        load_avg_15m=round(load[2], 2),
    )


def collect_memory() -> MemoryInfo:
    vm = psutil.virtual_memory()
    sw = psutil.swap_memory()
    return MemoryInfo(
        total_mb=vm.total // 1024 // 1024,
        available_mb=vm.available // 1024 // 1024,
        used_mb=vm.used // 1024 // 1024,
        usage_percent=vm.percent,
        swap_total_mb=sw.total // 1024 // 1024,
        swap_used_mb=sw.used // 1024 // 1024,
        swap_percent=sw.percent,
    )


def collect_disks() -> list[DiskPartition]:
    partitions = []
    for part in psutil.disk_partitions(all=False):
        try:
            usage = psutil.disk_usage(part.mountpoint)
        except PermissionError:
            continue
        partitions.append(DiskPartition(
            device=part.device,
            mountpoint=part.mountpoint,
            fstype=part.fstype,
            total_gb=round(usage.total / 1e9, 2),
            used_gb=round(usage.used / 1e9, 2),
            free_gb=round(usage.free / 1e9, 2),
            usage_percent=usage.percent,
        ))
    return partitions


# Stores (timestamp, bytes_recv, bytes_sent) per interface for rate calculation
_prev_net: dict[str, tuple[float, int, int]] = {}
_prev_net_lock = threading.Lock()


def collect_network() -> list[NetworkInterface]:
    now = time.time()
    stats = psutil.net_if_stats()
    io = psutil.net_io_counters(pernic=True)
    interfaces = []
    new_prev: dict[str, tuple[float, int, int]] = {}

    with _prev_net_lock:
        prev_snapshot = dict(_prev_net)

    for name, counters in io.items():
        if name == "lo":
            continue

        recv_rate = sent_rate = None
        if name in prev_snapshot:
            prev_time, prev_recv, prev_sent = prev_snapshot[name]
            dt = now - prev_time
            if dt > 0:
                recv_rate = (counters.bytes_recv - prev_recv) / dt
                sent_rate = (counters.bytes_sent - prev_sent) / dt

        new_prev[name] = (now, counters.bytes_recv, counters.bytes_sent)
        nic_stats = stats.get(name)
        interfaces.append(NetworkInterface(
            name=name,
            bytes_sent=counters.bytes_sent,
            bytes_recv=counters.bytes_recv,
            packets_sent=counters.packets_sent,
            packets_recv=counters.packets_recv,
            errors_in=counters.errin,
            errors_out=counters.errout,
            speed_mbps=nic_stats.speed if nic_stats else None,
            recv_rate_bps=recv_rate,
            sent_rate_bps=sent_rate,
        ))

    with _prev_net_lock:
        _prev_net.update(new_prev)
    return interfaces


def collect_gpus() -> list[GpuInfo]:
    if not NVML_AVAILABLE:
        return []
    assert pynvml is not None
    gpus = []
    count = pynvml.nvmlDeviceGetCount()
    for i in range(count):
        handle = pynvml.nvmlDeviceGetHandleByIndex(i)
        mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
        util = pynvml.nvmlDeviceGetUtilizationRates(handle)

        try:
            temp = float(pynvml.nvmlDeviceGetTemperature(handle, pynvml.NVML_TEMPERATURE_GPU))
        except Exception:
            temp = None

        try:
            power_draw = pynvml.nvmlDeviceGetPowerUsage(handle) / 1000.0
            power_limit = pynvml.nvmlDeviceGetEnforcedPowerLimit(handle) / 1000.0
        except Exception:
            power_draw = power_limit = None

        gpus.append(GpuInfo(
            index=i,
            name=pynvml.nvmlDeviceGetName(handle),
            driver_version=pynvml.nvmlSystemGetDriverVersion(),
            vram_total_mb=mem.total // 1024 // 1024,
            vram_used_mb=mem.used // 1024 // 1024,
            vram_free_mb=mem.free // 1024 // 1024,
            vram_percent=round(mem.used / mem.total * 100, 1),
            gpu_usage_percent=float(util.gpu),
            temperature_c=temp,
            power_draw_w=power_draw,
            power_limit_w=power_limit,
        ))
    return gpus


def collect_temperatures() -> list[TemperatureEntry]:
    try:
        sensors = psutil.sensors_temperatures()
    except AttributeError:
        return []
    entries = []
    for chip, readings in sensors.items():
        for r in readings:
            label = f"{chip} / {r.label}" if r.label else chip
            entries.append(TemperatureEntry(
                label=label,
                current_c=r.current,
                high_c=r.high,
                critical_c=r.critical,
            ))
    return entries


def collect_top_processes(limit: int = 20) -> list[ProcessInfo]:
    procs = []
    for proc in psutil.process_iter(["pid", "name", "username", "status", "cpu_percent", "memory_info"]):
        try:
            info = proc.info
            procs.append(ProcessInfo(
                pid=info["pid"],
                name=info["name"] or "",
                username=info["username"] or "",
                status=info["status"] or "",
                cpu_percent=info["cpu_percent"] or 0.0,
                memory_mb=round((info["memory_info"].rss if info["memory_info"] else 0) / 1024 / 1024, 1),
            ))
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            continue
    procs.sort(key=lambda p: p.cpu_percent, reverse=True)
    return procs[:limit]


_services_cache: tuple[float, list[ServiceInfo]] | None = None
_services_lock = threading.Lock()
SERVICES_TTL = 30.0


def collect_services() -> list[ServiceInfo]:
    global _services_cache
    with _services_lock:
        if _services_cache is not None:
            cached_at, cached = _services_cache
            if time.time() - cached_at < SERVICES_TTL:
                return cached
    try:
        units_result = subprocess.run(
            ["systemctl", "list-units", "--type=service", "--all", "--no-pager", "--no-legend"],
            capture_output=True, text=True, timeout=5,
        )
        files_result = subprocess.run(
            ["systemctl", "list-unit-files", "--type=service", "--no-pager", "--no-legend"],
            capture_output=True, text=True, timeout=5,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return []

    # Build enabled map from a single list-unit-files call (replaces N is-enabled calls)
    enabled_map: dict[str, bool] = {}
    for line in files_result.stdout.splitlines():
        parts = line.split()
        if len(parts) < 2:
            continue
        name = parts[0].removesuffix(".service")
        enabled_map[name] = parts[1] in ("enabled", "static")

    services = []
    for line in units_result.stdout.splitlines():
        parts = line.split()
        if len(parts) < 4:
            continue
        unit_name = parts[0].removesuffix(".service")
        load_state = parts[1]
        active_state = parts[2]
        sub_state = parts[3]

        if load_state != "loaded":
            continue

        services.append(ServiceInfo(
            name=unit_name,
            status=active_state,
            sub_status=sub_state,
            enabled=enabled_map.get(unit_name, False),
        ))

    result = sorted(services, key=lambda s: s.name)
    with _services_lock:
        _services_cache = (time.time(), result)
    return result


# ── Helpers ───────────────────────────────────────────────────────────────────

def _cpu_model_name() -> str:
    try:
        with open("/proc/cpuinfo") as f:
            for line in f:
                if line.startswith("model name"):
                    return line.split(":", 1)[1].strip()
    except OSError:
        pass
    return "Unknown"


def _uptime_seconds() -> int:
    return int(time.time() - psutil.boot_time())


def _hostname() -> str:
    return socket.gethostname()


# ── App ───────────────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Warm up cpu_percent (first call always returns 0.0)
    psutil.cpu_percent(interval=None)
    for proc in psutil.process_iter(["cpu_percent"]):
        try:
            proc.cpu_percent(interval=None)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    yield
    if NVML_AVAILABLE and pynvml is not None:
        pynvml.nvmlShutdown()


app = FastAPI(title="Hardware Manager Agent", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET"],
    allow_headers=["*"],
)


@app.middleware("http")
async def require_api_key(request: Request, call_next):
    if API_KEY and request.headers.get("X-API-Key") != API_KEY:
        return JSONResponse({"detail": "Unauthorized"}, status_code=401)
    return await call_next(request)


@app.get("/", include_in_schema=False)
async def root():
    return {"status": "ok", "hostname": _hostname()}


@app.get("/snapshot", response_model=SystemSnapshot)
async def snapshot():
    """Full system snapshot — all collectors run concurrently in threads."""
    (cpu, memory, disks, network, gpus, temperatures, processes, services) = (
        await asyncio.gather(
            asyncio.to_thread(collect_cpu),
            asyncio.to_thread(collect_memory),
            asyncio.to_thread(collect_disks),
            asyncio.to_thread(collect_network),
            asyncio.to_thread(collect_gpus),
            asyncio.to_thread(collect_temperatures),
            asyncio.to_thread(collect_top_processes),
            asyncio.to_thread(collect_services),
        )
    )
    return SystemSnapshot(
        hostname=_hostname(),
        uptime_seconds=_uptime_seconds(),
        cpu=cpu,
        memory=memory,
        disks=disks,
        network=network,
        gpus=gpus,
        temperatures=temperatures,
        top_processes=processes,
        services=services,
    )


@app.get("/cpu", response_model=CpuInfo)
async def cpu():
    return await asyncio.to_thread(collect_cpu)


@app.get("/memory", response_model=MemoryInfo)
async def memory():
    return await asyncio.to_thread(collect_memory)


@app.get("/disks", response_model=list[DiskPartition])
async def disks():
    return await asyncio.to_thread(collect_disks)


@app.get("/network", response_model=list[NetworkInterface])
async def network():
    return await asyncio.to_thread(collect_network)


@app.get("/gpus", response_model=list[GpuInfo])
async def gpus():
    return await asyncio.to_thread(collect_gpus)


@app.get("/temperatures", response_model=list[TemperatureEntry])
async def temperatures():
    return await asyncio.to_thread(collect_temperatures)


@app.get("/processes", response_model=list[ProcessInfo])
async def processes(limit: int = 20):
    return await asyncio.to_thread(collect_top_processes, limit)


@app.get("/services", response_model=list[ServiceInfo])
async def services():
    return await asyncio.to_thread(collect_services)


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=False)
