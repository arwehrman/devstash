import { Check } from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";

export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[83.5rem] px-4 sm:px-8 lg:px-12", className)}
      {...props}
    />
  );
}

export function SectionHeading({ className, ...props }: React.ComponentProps<"h2">) {
  return (
    <h2
      className={cn(
        "text-[clamp(1.9rem,3.8vw,3rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance",
        className,
      )}
      {...props}
    />
  );
}

export function HighlightBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <Badge
      className={cn("h-6.5 bg-blue-600 px-2.75 text-[0.8125rem] text-white", className)}
      {...props}
    />
  );
}

export function CheckList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("grid gap-3", className)} {...props} />;
}

export function CheckListItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <Check className="mt-1 size-4.5 shrink-0 text-item-link" aria-hidden />
      <span>{children}</span>
    </li>
  );
}
