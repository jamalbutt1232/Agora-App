import { BadgeCheck } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Props = {
  className?: string;
  label?: string;
  size?: "sm" | "md";
};

/** Verified public figure indicator (Milestone 4). */
export function VerifiedBadge({
  className,
  label = "Verified",
  size = "sm",
}: Props) {
  const icon = size === "sm" ? 14 : 18;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800",
        size === "md" && "px-2.5 py-1 text-sm",
        className,
      )}
      title={label}
    >
      <BadgeCheck width={icon} height={icon} aria-hidden />
      <span className="text-xs font-medium">{label}</span>
    </span>
  );
}
