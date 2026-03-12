import { usageColor } from "@/lib/api"

interface Props {
  value: number
  label?: string
  showValue?: boolean
  className?: string
}

export default function UsageBar({ value, label, showValue = true, className = "" }: Props) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className={className}>
      {(label || showValue) && (
        <div className="flex justify-between text-xs text-zinc-400 mb-1">
          {label && <span>{label}</span>}
          {showValue && <span>{clamped.toFixed(1)}%</span>}
        </div>
      )}
      <div className="h-1.5 w-full rounded-full bg-zinc-800">
        <div
          className={`h-1.5 rounded-full transition-all duration-500 ${usageColor(clamped)}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
