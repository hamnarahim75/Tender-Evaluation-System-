import { cn } from "@/lib/utils";

interface ConfidenceBarProps {
  value: number;
  className?: string;
  showLabel?: boolean;
  size?: "sm" | "md";
}

export function ConfidenceBar({ value, className, showLabel = true, size = "md" }: ConfidenceBarProps) {
  const color = value >= 90 ? "bg-green-500" : value >= 70 ? "bg-yellow-500" : "bg-red-500";
  const textColor = value >= 90 ? "text-green-400" : value >= 70 ? "text-yellow-400" : "text-red-400";
  const h = size === "sm" ? "h-1.5" : "h-2";

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className={cn("flex-1 rounded-full overflow-hidden bg-white/10", h)}>
        <div
          className={cn("h-full rounded-full transition-all", color)}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
      {showLabel && (
        <span className={cn("text-xs font-mono font-semibold min-w-[2.5rem] text-right tabular-nums", textColor)}>
          {Math.round(value)}%
        </span>
      )}
    </div>
  );
}
