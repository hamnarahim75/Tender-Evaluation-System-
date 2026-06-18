import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground border border-input",
        success: "bg-success text-success-foreground",
        warning: "bg-warning text-warning-foreground",
        info: "bg-blue-500 text-white",
        muted: "bg-muted text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  status: string;
}

export function StatusBadge({ className, variant, status, ...props }: StatusBadgeProps) {
  let mappedVariant = variant;
  
  if (!mappedVariant) {
    const s = status.toLowerCase();
    if (["active", "open", "approved", "completed", "verified"].includes(s)) {
      mappedVariant = "success";
    } else if (["draft", "pending", "processing", "under_review", "needs_review"].includes(s)) {
      mappedVariant = "warning";
    } else if (["closed", "awarded", "failed", "rejected", "missing", "inactive"].includes(s)) {
      mappedVariant = "destructive";
    } else if (["partial"].includes(s)) {
      mappedVariant = "info";
    } else {
      mappedVariant = "muted";
    }
  }

  return (
    <div className={cn(badgeVariants({ variant: mappedVariant }), className)} {...props}>
      {status.replace(/_/g, " ").toUpperCase()}
    </div>
  );
}
